extends Node3D

# MA3 KENYA - early 3D arcade-driving prototype.
# All meshes are procedural placeholders; replace with original/licensed art for release.

const ROAD_END := -90.0
const LANES := [-3.0, 0.0, 3.0]
const BASE_SPEED := 23.0
const MAX_SPEED := 42.0

var rng := RandomNumberGenerator.new()
var player: VehicleBody3D
var camera: Camera3D
var hud: CanvasLayer
var score_label: Label
var coin_label: Label
var speed_label: Label
var message_label: Label
var objects: Array[Node3D] = []
var distance := 0.0
var coins := 0
var speed := 0.0
var throttle_input := 0.0
var brake_input := 0.0
var steer := 0.0
var spawn_timer := 0.8
var game_over := false
var cash := 2500
var reputation := 0
var fleet := 1
var parts_stock := {"Tyres": 0, "Engine": 0, "Rims": 0}
var market_panel: PanelContainer
var market_text: Label
var market_open := false
var route_name := "Nairobi–Naivasha"
var fare_income := 0
var fuel := 100.0
var route_index := 0
var route_goal := 350.0
var route_reward := 1800
var mission_label: Label
var engine_health := 100.0
var best_distance := 0.0
var engine_level := 0
var tyre_level := 0
var nitro := 100.0
var rolling_wheels: Array[Node3D] = []
var road_segments: Array[StaticBody3D] = []
const ROAD_SEGMENT_LENGTH := 100.0
const ROAD_SEGMENT_COUNT := 5
var lateral_velocity := 0.0
var nitro_pressed := false
var touch_throttle := false
var touch_brake := false
var touch_left := false
var touch_right := false
var camera_base_fov := 72.0
var challenge_mode := "CLASSIC RUN"
var challenge_elapsed := 0.0
var challenge_score := 0
var police_pressure := 0.0
var police_spawn_timer := 18.0
var event_label: Label


func _ready() -> void:
	rng.randomize()
	_load_progress()
	_build_environment()
	_build_roadside()
	_build_player()
	_build_camera()
	_build_hud()
	message_label.text = "MA3 KENYA • %s • HOLD W / ACCELERATE TO DRIVE" % challenge_mode

func _physics_process(_delta: float) -> void:
	if not is_instance_valid(player):
		return
	if game_over:
		player.engine_force = 0.0
		player.brake = 1800.0
		return
	var boosting := (Input.is_key_pressed(KEY_SHIFT) or nitro_pressed) and nitro > 0.0
	var engine_power := 17500.0 + float(engine_level) * 1600.0
	if boosting:
		engine_power *= 1.45
	player.engine_force = engine_power * throttle_input
	player.brake = 2600.0 * brake_input
	for child in player.get_children():
		if child is VehicleWheel3D:
			if child.use_as_steering:
				child.steering = steer * 0.34
	# Gentle stability assistance; the wheel suspension still handles road contact.
	player.angular_velocity.y = clampf(player.angular_velocity.y, -1.8, 1.8)


func _process(delta: float) -> void:
	if game_over:
		return
	var throttle := maxf(Input.get_action_strength("accelerate"), 1.0 if touch_throttle else 0.0)
	var braking := maxf(Input.get_action_strength("brake"), 1.0 if touch_brake else 0.0)
	var boosting := (Input.is_key_pressed(KEY_SHIFT) or nitro_pressed) and nitro > 0.0
	throttle_input = throttle
	brake_input = braking
	if boosting:
		nitro = maxf(0.0, nitro - 28.0 * delta)
	else:
		nitro = minf(100.0, nitro + 8.0 * delta)
	speed = player.linear_velocity.length() * 3.6

	var direction := maxf(Input.get_action_strength("steer_right"), 1.0 if touch_right else 0.0) - maxf(Input.get_action_strength("steer_left"), 1.0 if touch_left else 0.0)
	steer = direction if absf(direction) > 0.1 else steer
	if absf(direction) < 0.1:
		steer = move_toward(steer, 0.0, delta * 2.8)
	var grip := 7.5 + tyre_level * 0.7
	lateral_velocity = move_toward(lateral_velocity, steer * speed * 0.018, grip * delta)
	player.rotation.z = lerpf(player.rotation.z, -steer * 0.10, delta * 2.0)

	for wheel in rolling_wheels:
		wheel.rotate_x(speed * delta * 0.11)
	var movement := speed / 3.6 * delta
	challenge_elapsed += delta
	if challenge_mode == "TIME TRIAL" and challenge_elapsed >= 90.0:
		game_over = true
		message_label.text = "90-SECOND CHALLENGE OVER • SCORE %d • TAP RESTART" % challenge_score
	if challenge_mode == "STUNT FRENZY":
		challenge_score += int(maxf(0.0, absf(steer) * speed - 18.0) * delta)
	if challenge_mode == "POLICE SURVIVAL":
		police_pressure = minf(100.0, police_pressure + delta * 1.1)
		police_spawn_timer -= delta
		if police_spawn_timer <= 0.0:
			_spawn_police()
			police_spawn_timer = rng.randf_range(13.0, 19.0)
		if police_pressure >= 100.0:
			game_over = true
			message_label.text = "POLICE CAUGHT YOU • SCORE %d • RESTART" % challenge_score
	distance += movement
	player.position.x = clampf(player.position.x, -4.0, 4.0)
	best_distance = maxf(best_distance, distance)
	fuel = maxf(0.0, fuel - movement * 0.012)
	cash += int(movement * 0.35)
	fare_income += int(movement * 0.12)
	# Recycle road tiles behind the vehicle to keep the route continuous.
	for segment in road_segments:
		if segment.position.z > player.position.z + ROAD_SEGMENT_LENGTH * 0.5:
			var farthest_z := road_segments[0].position.z
			for other_segment in road_segments:
				farthest_z = minf(farthest_z, other_segment.position.z)
			segment.position.z = farthest_z - ROAD_SEGMENT_LENGTH
	# Traffic and collectibles stay in world space; remove them once passed.
	for item in objects:
		if not is_instance_valid(item):
			continue
		if item.get_meta("is_police", false):
			item.position.z = move_toward(item.position.z, player.position.z + 3.8, (9.0 + police_pressure * 0.10) * delta)
			item.position.x = move_toward(item.position.x, player.position.x, 2.0 * delta)
		elif item.get_meta("is_rival", false):
			item.position.z = move_toward(item.position.z, player.position.z + 45.0, 5.5 * delta)
			if absf(item.position.z - player.position.z) < 7.0:
				challenge_score += 2
		if item.position.z > player.position.z + 25.0 or item.position.z < player.position.z - 100.0:
			item.queue_free()
	objects = objects.filter(func(item): return is_instance_valid(item))

	spawn_timer -= delta
	if spawn_timer <= 0.0:
		spawn_timer = rng.randf_range(1.6, 2.4)
		_spawn_object()
	_check_collisions()
	if fuel <= 0.0 and not game_over:
		game_over = true
		message_label.text = "OUT OF FUEL! Open MARKET / GARAGE and refuel before your next run."
	if distance >= route_goal and not game_over:
		cash += route_reward
		reputation += 5
		_save_progress()
		route_index = (route_index + 1) % 4
		route_name = ["Nairobi–Naivasha", "Naivasha–Nakuru", "Nakuru–Eldoret", "Nairobi–Thika"][route_index]
		route_goal += 350.0
		route_reward += 500
		message_label.text = "ROUTE COMPLETE! KSh %d bonus. Next: %s" % [route_reward - 500, route_name]
		_update_market_text()
	camera.position.x = lerpf(camera.position.x, player.position.x * 0.22, delta * 2.5)
	camera.position.z = lerpf(camera.position.z, player.position.z + 12.0, delta * 4.0)
	camera.position.y = lerpf(camera.position.y, player.position.y + 5.0, delta * 3.0)
	camera.fov = lerpf(camera.fov, camera_base_fov + (8.0 if boosting else clampf((speed - BASE_SPEED) * 0.12, 0.0, 5.0)), delta * 2.0)
	score_label.text = "DISTANCE  %d m" % int(distance)
	coin_label.text = "COINS  %d   •   CASH KSh %d" % [coins, cash]
	speed_label.text = "SPEED %d  •  FUEL %.0f%%  •  NITRO %.0f%%" % [int(speed), fuel, nitro]
	if is_instance_valid(mission_label):
		mission_label.text = "%s • %d m to route goal • CHALLENGE SCORE %d" % [challenge_mode, maxi(0, int(route_goal - distance)), challenge_score]
	if is_instance_valid(event_label):
		event_label.text = "POLICE HEAT %d%% • %ds LEFT" % [int(police_pressure), maxi(0, 90 - int(challenge_elapsed))]

func _build_environment() -> void:
	var light := DirectionalLight3D.new()
	light.rotation_degrees = Vector3(-48, -25, 0)
	light.light_energy = 1.25
	add_child(light)

	var world := WorldEnvironment.new()
	var env := Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sky_mat := ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color("#245b87")
	sky_mat.sky_horizon_color = Color("#d5d9c8")
	sky.sky_material = sky_mat
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("#aab9b0")
	env.ambient_light_energy = 0.7
	world.environment = env
	add_child(world)

func _build_roadside() -> void:
	# Five recycled physics road tiles create a continuous highway.
	for i in range(ROAD_SEGMENT_COUNT):
		var segment := StaticBody3D.new()
		segment.name = "HighwaySegment_%02d" % i
		segment.position.z = -40.0 - float(i) * ROAD_SEGMENT_LENGTH
		var collision := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = Vector3(11.0, 0.6, ROAD_SEGMENT_LENGTH)
		collision.shape = shape
		collision.position.y = -0.3
		segment.add_child(collision)
		_box(segment, Vector3(0, -0.3, 0), Vector3(10.0, 0.6, ROAD_SEGMENT_LENGTH), Color("#30343a"))
		_box(segment, Vector3(-5.55, -0.28, 0), Vector3(1.1, 0.62, ROAD_SEGMENT_LENGTH), Color("#8a7655"))
		_box(segment, Vector3(5.55, -0.28, 0), Vector3(1.1, 0.62, ROAD_SEGMENT_LENGTH), Color("#8a7655"))
		for z in range(-48, 50, 8):
			for x in [-1.7, 1.7]:
				_box(segment, Vector3(x, 0.015, float(z)), Vector3(0.12, 0.025, 3.0), Color("#f3e5a7"))
		add_child(segment)
		road_segments.append(segment)
	# Distant Nairobi skyline, roadside kiosks and Rift Valley-style ridgelines.
	for side in [-1, 1]:
		for i in range(16):
			var building_z := -float(i) * 28.0 - 12.0
			var building_x := float(side) * rng.randf_range(24.0, 42.0)
			var height := rng.randf_range(7.0, 24.0)
			var width := rng.randf_range(5.0, 10.0)
			var building := Node3D.new()
			building.position = Vector3(building_x, height * 0.5, building_z)
			add_child(building)
			_box(building, Vector3.ZERO, Vector3(width, height, 8.0), [Color("#b7a58a"), Color("#8799a2"), Color("#c5b99e")][rng.randi_range(0, 2)])
			for floor_index in range(maxi(1, int(height / 3.0))):
				for window_index in range(2):
					_box(building, Vector3(-width * 0.25 + float(window_index) * width * 0.5, -height * 0.5 + 1.8 + float(floor_index) * 2.8, 4.06), Vector3(1.0, 1.25, 0.05), Color("#5f91a5"))
	# Kenyan road furniture: reflector posts, guardrails and occasional bus-stop shelters.
	for side in [-1, 1]:
		for i in range(36):
			var post_z := -float(i) * 13.0 - 5.0
			_box(self, Vector3(float(side) * 6.1, 0.65, post_z), Vector3(0.12, 1.3, 0.12), Color("#e8e5d8"))
			_box(self, Vector3(float(side) * 6.1, 0.85, post_z), Vector3(0.14, 0.25, 0.14), Color("#f4b72e"))
		for i in range(12):
			var shelter_z := -float(i) * 42.0 - 24.0
			var shelter_x := float(side) * 8.0
			_box(self, Vector3(shelter_x, 1.3, shelter_z), Vector3(3.2, 0.12, 1.8), Color("#253b4b"))
			for support_x in [-1.4, 1.4]:
				_box(self, Vector3(shelter_x + support_x, 0.65, shelter_z), Vector3(0.12, 1.3, 0.12), Color("#c5cbd0"))
	for side in [-1, 1]:
		for i in range(48):
			var z := -float(i) * 9.0 - 8.0
			var x := float(side) * rng.randf_range(12.0, 23.0)
			_mountain(Vector3(x, 0, z), rng.randf_range(5.0, 9.0))
		for i in range(90):
			var tree_z := rng.randf_range(-480.0, 20.0)
			var tree_x := float(side) * rng.randf_range(8.0, 16.0)
			_tree(Vector3(tree_x, 0, tree_z))

func _build_player() -> void:
	player = VehicleBody3D.new()
	player.name = "PlayerNganyaPhysics"
	player.mass = 2600.0
	player.position = Vector3(0, 0, 5)
	player.linear_damp = 1.8
	player.angular_damp = 3.5
	add_child(player)
	var chassis_collision := CollisionShape3D.new()
	var chassis_shape := BoxShape3D.new()
	chassis_shape.size = Vector3(2.05, 1.25, 4.25)
	chassis_collision.shape = chassis_shape
	chassis_collision.position = Vector3(0, 1.05, 0)
	player.add_child(chassis_collision)

	# Long Kenyan matatu body, bumpers, lower skirts and roofline.
	_box(player, Vector3(0, 1.05, 0), Vector3(2.12, 1.38, 4.35), Color("#5b176f"))
	_box(player, Vector3(0, 0.48, 0), Vector3(2.18, 0.28, 4.42), Color("#17191f"))
	_box(player, Vector3(0, 1.78, -0.18), Vector3(1.98, 0.12, 3.65), Color("#1b2430"))
	_box(player, Vector3(0, 0.69, -2.19), Vector3(2.2, 0.28, 0.16), Color("#252b32"))
	_box(player, Vector3(0, 0.68, 2.19), Vector3(2.2, 0.28, 0.16), Color("#252b32"))

	# Front windscreen, rear glass and side glazing.
	_box(player, Vector3(0, 1.83, 1.68), Vector3(1.72, 0.78, 0.045), Color("#72c8dc"))
	_box(player, Vector3(0, 1.83, -1.78), Vector3(1.72, 0.72, 0.045), Color("#263c4a"))
	for side in [-1.0, 1.0]:
		for z in [-1.18, -0.35, 0.48, 1.22]:
			_box(player, Vector3(side * 1.075, 1.72, z), Vector3(0.035, 0.66, 0.68), Color("#a3e4ec"))
			_box(player, Vector3(side * 1.1, 1.72, z + 0.38), Vector3(0.055, 0.78, 0.045), Color("#d5dce0"))
		_box(player, Vector3(side * 1.11, 1.08, 0), Vector3(0.06, 0.12, 3.85), Color("#f5bd27"))
		_box(player, Vector3(side * 1.18, 1.3, 1.45), Vector3(0.32, 0.12, 0.42), Color("#20252b"))
		_box(player, Vector3(side * 1.29, 1.35, 1.48), Vector3(0.04, 0.2, 0.28), Color("#9bdde8"))

	# Cabin floor, right-hand-drive cockpit and passenger seating.
	_box(player, Vector3(0, 1.12, 0), Vector3(1.82, 0.08, 3.45), Color("#30343a"))
	_box(player, Vector3(0.58, 1.48, 1.12), Vector3(0.66, 0.12, 0.42), Color("#171b22"))
	_box(player, Vector3(0.58, 1.69, 1.28), Vector3(0.62, 0.42, 0.12), Color("#242b35"))
	_box(player, Vector3(0.58, 1.58, 1.02), Vector3(0.04, 0.38, 0.04), Color("#c4cbd0"))
	_box(player, Vector3(0.58, 1.92, 1.08), Vector3(0.04, 0.04, 0.34), Color("#e0e4e8"))
	for row in range(3):
		var z := 0.58 - float(row) * 0.82
		for x in [-0.48, 0.38]:
			_box(player, Vector3(x, 1.36, z), Vector3(0.62, 0.12, 0.48), Color("#c3266c"))
			_box(player, Vector3(x, 1.59, z - 0.18), Vector3(0.62, 0.42, 0.12), Color("#e04a86"))
			_box(player, Vector3(x, 1.82, z - 0.19), Vector3(0.38, 0.12, 0.08), Color("#242b35"))

	# Roof speaker wall, twin subwoofers and illuminated roof bars.
	for x in [-0.58, 0.58]:
		_box(player, Vector3(x, 2.18, -1.25), Vector3(0.68, 0.2, 0.42), Color("#11151b"))
		var speaker := _sphere(0.17, Color("#19d9ed"))
		speaker.position = Vector3(x, 2.2, -1.02)
		player.add_child(speaker)
	for x in [-0.48, 0.48]:
		_box(player, Vector3(x, 2.03, 0.35), Vector3(0.34, 0.1, 0.34), Color("#090d12"))
	_box(player, Vector3(0, 2.25, 0), Vector3(1.65, 0.045, 3.2), Color("#18d8e8"))
	_box(player, Vector3(0, 2.28, -1.96), Vector3(1.55, 0.08, 0.18), Color("#f4bd28"))

	# Bright front lamps, rear lamps, route board and custom livery panels.
	for x in [-0.72, 0.72]:
		_box(player, Vector3(x, 0.99, 2.22), Vector3(0.42, 0.25, 0.06), Color("#fff0b0"))
		_box(player, Vector3(x, 0.99, -2.22), Vector3(0.34, 0.22, 0.06), Color("#ed174c"))
		var lamp := OmniLight3D.new()
		lamp.position = Vector3(x, 1.0, 2.35)
		lamp.light_color = Color("#ffe7a0")
		lamp.light_energy = 0.8
		lamp.omni_range = 8.0
		player.add_child(lamp)
	_box(player, Vector3(0, 2.24, 1.96), Vector3(1.5, 0.22, 0.12), Color("#090e17"))
	_box(player, Vector3(0, 2.25, 2.035), Vector3(1.28, 0.045, 0.025), Color("#ffd52f"))
	_box(player, Vector3(0, 1.08, -2.24), Vector3(1.5, 0.12, 0.04), Color("#20d9ee"))

	# Four animated wheel assemblies with tyre, chrome rim, hub and bolts.
	for side in [-1.0, 1.0]:
		for z in [-1.42, 1.42]:
			var wheel := Node3D.new()
			wheel.position = Vector3(side * 1.08, 0.48, z)
			player.add_child(wheel)
			rolling_wheels.append(wheel)
			var tyre_mesh := CylinderMesh.new()
			tyre_mesh.top_radius = 0.43
			tyre_mesh.bottom_radius = 0.43
			tyre_mesh.height = 0.24
			tyre_mesh.radial_segments = 28
			var tyre := MeshInstance3D.new()
			tyre.mesh = tyre_mesh
			tyre.rotation.z = PI / 2.0
			var rubber := StandardMaterial3D.new()
			rubber.albedo_color = Color("#111318")
			rubber.roughness = 0.98
			tyre.material_override = rubber
			wheel.add_child(tyre)
			var rim_mesh := CylinderMesh.new()
			rim_mesh.top_radius = 0.27
			rim_mesh.bottom_radius = 0.27
			rim_mesh.height = 0.255
			rim_mesh.radial_segments = 24
			var rim := MeshInstance3D.new()
			rim.mesh = rim_mesh
			rim.rotation.z = PI / 2.0
			var chrome := StandardMaterial3D.new()
			chrome.albedo_color = Color("#c7d3dc")
			chrome.metallic = 0.85
			chrome.roughness = 0.22
			rim.material_override = chrome
			wheel.add_child(rim)
			var hub := _sphere(0.13, Color("#f4bd28"))
			hub.position.x = side * 0.14
			wheel.add_child(hub)
			var suspension_wheel := VehicleWheel3D.new()
			suspension_wheel.name = ("Front" if z > 0.0 else "Rear") + ("Left" if side < 0.0 else "Right") + "Suspension"
			suspension_wheel.position = Vector3(side * 1.02, 0.48, z)
			suspension_wheel.wheel_radius = 0.43
			suspension_wheel.wheel_rest_length = 0.18
			suspension_wheel.suspension_travel = 0.16
			suspension_wheel.suspension_stiffness = 28.0
			suspension_wheel.damping_compression = 4.2
			suspension_wheel.damping_relaxation = 5.0
			suspension_wheel.wheel_friction_slip = 3.2
			suspension_wheel.use_as_traction = z < 0.0
			suspension_wheel.use_as_steering = z > 0.0
			player.add_child(suspension_wheel)

	var nameplate := Label3D.new()
	nameplate.text = "MA3 KENYA  •  254"
	nameplate.font_size = 30
	nameplate.modulate = Color("#fff2a8")
	nameplate.position = Vector3(0, 2.45, 2.12)
	nameplate.rotation_degrees.y = 180
	player.add_child(nameplate)

func _build_camera() -> void:
	camera = Camera3D.new()
	camera.position = Vector3(0, 5.0, 12.0)
	camera.rotation_degrees = Vector3(-17, 0, 0)
	camera.fov = 72
	add_child(camera)
	camera.current = true

func _build_hud() -> void:
	hud = CanvasLayer.new()
	add_child(hud)
	var top := HBoxContainer.new()
	top.position = Vector2(18, 14)
	top.add_theme_constant_override("separation", 22)
	hud.add_child(top)
	score_label = _new_label("DISTANCE  0 m")
	coin_label = _new_label("COINS  0")
	speed_label = _new_label("SPEED  23 km/h")
	top.add_child(score_label)
	top.add_child(coin_label)
	top.add_child(speed_label)
	message_label = _new_label("MA3 KENYA  •  MOUNTAIN RUN")
	message_label.position = Vector2(18, 52)
	mission_label = _new_label("NEXT ROUTE BONUS: KSh 1,800")
	mission_label.position = Vector2(18, 78)
	hud.add_child(mission_label)
	message_label.add_theme_font_size_override("font_size", 20)
	hud.add_child(message_label)

	var mode_row := HBoxContainer.new()
	mode_row.position = Vector2(18, 112)
	mode_row.add_theme_constant_override("separation", 6)
	hud.add_child(mode_row)
	for mode in ["CLASSIC RUN", "POLICE SURVIVAL", "STUNT FRENZY", "TIME TRIAL"]:
		var mode_btn := _new_button(mode)
		mode_btn.custom_minimum_size = Vector2(142, 38)
		mode_btn.pressed.connect(func(): _set_challenge(mode))
		mode_row.add_child(mode_btn)
	event_label = _new_label("POLICE HEAT 0% • 90s LEFT")
	event_label.position = Vector2(18, 92)
	hud.add_child(event_label)
	var controls := HBoxContainer.new()
	controls.anchor_top = 1.0
	controls.anchor_right = 1.0
	controls.anchor_bottom = 1.0
	controls.offset_left = 15
	controls.offset_top = -78
	controls.offset_right = -15
	controls.offset_bottom = -12
	controls.alignment = BoxContainer.ALIGNMENT_CENTER
	controls.add_theme_constant_override("separation", 10)
	hud.add_child(controls)
	var left := _new_button("◀ LEFT")
	var right := _new_button("RIGHT ▶")
	var gas := _new_button("ACCELERATE")
	var brake := _new_button("BRAKE")
	var boost := _new_button("⚡ NITRO")
	for button in [left, right, gas, brake, boost]:
		controls.add_child(button)
	left.button_down.connect(func(): touch_left = true)
	left.button_up.connect(func(): touch_left = false)
	right.button_down.connect(func(): touch_right = true)
	right.button_up.connect(func(): touch_right = false)
	gas.button_down.connect(func(): touch_throttle = true)
	gas.button_up.connect(func(): touch_throttle = false)
	brake.button_down.connect(func(): touch_brake = true)
	brake.button_up.connect(func(): touch_brake = false)
	boost.button_down.connect(func(): nitro_pressed = true)
	boost.button_up.connect(func(): nitro_pressed = false)
	var restart := Button.new()
	restart.text = "RESTART"
	restart.position = Vector2(18, 88)
	restart.pressed.connect(_restart)
	hud.add_child(restart)
	var market_button := _new_button("MARKET / GARAGE")
	market_button.custom_minimum_size = Vector2(170, 48)
	market_button.position = Vector2(18, 156)
	market_button.pressed.connect(_toggle_market)
	hud.add_child(market_button)
	_build_market_panel()

func _spawn_object() -> void:
	var lane_x: float = LANES[rng.randi_range(0, 2)]
	var roll := rng.randf()
	if roll < 0.28:
		var coin := _sphere(0.7, Color("#ffd12b"))
		coin.position = Vector3(lane_x, 1.1, player.position.z - 65.0)
		coin.set_meta("is_coin", true)
		add_child(coin)
		objects.append(coin)
	elif roll < 0.50:
		_make_ai_vehicle(lane_x, player.position.z - 70.0, true, false)
	elif roll < 0.76:
		_make_ai_vehicle(lane_x, player.position.z - 65.0, false, false)
	else:
		var hazard := _make_ai_vehicle(lane_x, player.position.z - 65.0, false, false)
		hazard.set_meta("is_hazard", true)

func _make_ai_vehicle(lane_x: float, z_pos: float, rival: bool, police: bool) -> Node3D:
	var vehicle := Node3D.new()
	vehicle.position = Vector3(lane_x, 0.0, z_pos)
	vehicle.set_meta("is_rival", rival)
	vehicle.set_meta("is_police", police)
	vehicle.set_meta("is_hazard", not rival and not police)
	add_child(vehicle)
	var body_color := Color("#db273b") if police else (Color("#e0a51d") if rival else Color("#2776b8"))
	_box(vehicle, Vector3(0, 0.85, 0), Vector3(1.9, 1.45, 3.8), body_color)
	_box(vehicle, Vector3(0, 1.62, -0.15), Vector3(1.52, 0.68, 1.7), Color("#172a35"))
	for side in [-1.0, 1.0]:
		for z in [-1.25, 1.25]:
			var tire := _sphere(0.34, Color("#101216"))
			tire.scale = Vector3(0.55, 1.0, 1.0)
			tire.position = Vector3(side * 0.98, 0.43, z)
			vehicle.add_child(tire)
	if police:
		_box(vehicle, Vector3(0, 2.12, 0), Vector3(1.0, 0.16, 0.35), Color("#19a9ff"))
		vehicle.set_meta("is_hazard", false)
	objects.append(vehicle)
	return vehicle

func _spawn_police() -> void:
	var police := _make_ai_vehicle(player.position.x, player.position.z + 32.0, false, true)
	police.set_meta("is_hazard", false)
	message_label.text = "🚨 POLICE PURSUIT! SHAKE THE PATROL!"

func _check_collisions() -> void:
	for item in objects:
		if not is_instance_valid(item):
			continue
		if absf(item.position.z - player.position.z) < 2.8 and absf(item.position.x - player.position.x) < 1.55:
			if item.get_meta("is_coin", false):
				coins += 1
				challenge_score += 100
				cash += 150
				reputation += 1
				item.queue_free()
			elif item.get_meta("is_police", false):
				game_over = true
				message_label.text = "POLICE INTERCEPTED YOU • RESTART TO TRY AGAIN"
				_save_progress()
				return
			elif item.get_meta("is_hazard", false):
				game_over = true
				message_label.text = "CRASH! KSh %d cash • Best: %d m • Tap RESTART" % [cash, int(best_distance)]
				_save_progress()
				return

func _set_challenge(mode: String) -> void:
	challenge_mode = mode
	_restart()
	message_label.text = "CHALLENGE SELECTED: %s • GO DRIVE!" % mode

func _restart() -> void:
	for item in objects:
		if is_instance_valid(item):
			item.queue_free()
	objects.clear()
	for i in range(road_segments.size()):
		road_segments[i].position.z = -40.0 - float(i) * ROAD_SEGMENT_LENGTH
	distance = 0
	route_goal = 350.0
	route_reward = 1800
	fuel = 100.0
	coins = 0
	nitro = 100.0
	speed = 0.0
	throttle_input = 0.0
	brake_input = 0.0
	touch_throttle = false
	touch_brake = false
	touch_left = false
	touch_right = false
	steer = 0
	lateral_velocity = 0.0
	nitro_pressed = false
	spawn_timer = 0.8
	challenge_elapsed = 0.0
	challenge_score = 0
	police_pressure = 0.0
	police_spawn_timer = 10.0
	game_over = false
	player.position = Vector3(0, 0, 5)
	player.rotation = Vector3.ZERO
	player.linear_velocity = Vector3.ZERO
	player.engine_force = 0.0
	player.brake = 0.0
	player.angular_velocity = Vector3.ZERO
	message_label.text = "NEW RUN  •  " + route_name + "  •  KEEP YOUR EYES ON THE ROAD"
	_update_market_text()

func _new_label(text_value: String) -> Label:
	var label := Label.new()
	label.text = text_value
	label.add_theme_color_override("font_color", Color.WHITE)
	label.add_theme_color_override("font_shadow_color", Color.BLACK)
	label.add_theme_constant_override("shadow_offset_x", 2)
	label.add_theme_constant_override("shadow_offset_y", 2)
	label.add_theme_font_size_override("font_size", 18)
	return label

func _new_button(text_value: String) -> Button:
	var button := Button.new()
	button.text = text_value
	button.custom_minimum_size = Vector2(120, 58)
	return button

func _box(parent: Node, pos: Vector3, size: Vector3, color: Color) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	mesh.size = size
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	instance.position = pos
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	material.roughness = 0.85
	instance.material_override = material
	parent.add_child(instance)
	return instance

func _sphere(radius: float, color: Color) -> MeshInstance3D:
	var mesh := SphereMesh.new()
	mesh.radius = radius
	mesh.height = radius * 2.0
	var instance := MeshInstance3D.new()
	instance.mesh = mesh
	var material := StandardMaterial3D.new()
	material.albedo_color = color
	instance.material_override = material
	return instance

func _mountain(pos: Vector3, size: float) -> void:
	var mesh := CylinderMesh.new()
	mesh.top_radius = 0.15
	mesh.bottom_radius = size
	mesh.height = size * 1.7
	var mountain := MeshInstance3D.new()
	mountain.mesh = mesh
	mountain.position = pos + Vector3(0, size * 0.75, 0)
	mountain.rotation_degrees.z = rng.randf_range(-8, 8)
	var material := StandardMaterial3D.new()
	material.albedo_color = [Color("#52666b"), Color("#667c70"), Color("#7a8175")][rng.randi_range(0, 2)]
	mountain.material_override = material
	add_child(mountain)

func _tree(pos: Vector3) -> void:
	_box(self, pos + Vector3(0, 0.8, 0), Vector3(0.35, 1.6, 0.35), Color("#60432d"))
	var crown_mesh := SphereMesh.new()
	crown_mesh.radius = rng.randf_range(1.0, 1.6)
	crown_mesh.height = crown_mesh.radius * 2.0
	var crown := MeshInstance3D.new()
	crown.mesh = crown_mesh
	crown.position = pos + Vector3(0, 2.1, 0)
	var material := StandardMaterial3D.new()
	material.albedo_color = [Color("#174b32"), Color("#24603a"), Color("#326b3d")][rng.randi_range(0, 2)]
	crown.material_override = material
	add_child(crown)

func _build_market_panel() -> void:
	market_panel = PanelContainer.new()
	market_panel.position = Vector2(18, 160)
	market_panel.custom_minimum_size = Vector2(350, 340)
	market_panel.visible = false
	hud.add_child(market_panel)
	var scroll := ScrollContainer.new()
	scroll.custom_minimum_size = Vector2(330, 330)
	market_panel.add_child(scroll)
	var layout := VBoxContainer.new()
	layout.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	layout.add_theme_constant_override("separation", 7)
	scroll.add_child(layout)
	market_text = _new_label("")
	market_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	layout.add_child(market_text)
	var tyres := _new_button("BUY TYRES  KSh 800")
	tyres.pressed.connect(func(): _buy_part("Tyres", 800))
	tyres.custom_minimum_size = Vector2(120, 36)
	layout.add_child(tyres)
	var engine := _new_button("BUY ENGINE  KSh 3,500")
	engine.pressed.connect(func(): _buy_part("Engine", 3500))
	engine.custom_minimum_size = Vector2(120, 36)
	layout.add_child(engine)
	var rims := _new_button("BUY RIMS  KSh 1,200")
	rims.pressed.connect(func(): _buy_part("Rims", 1200))
	rims.custom_minimum_size = Vector2(120, 36)
	layout.add_child(rims)
	var sell := _new_button("SELL ALL PARTS")
	sell.pressed.connect(_sell_parts)
	sell.custom_minimum_size = Vector2(120, 36)
	layout.add_child(sell)
	var vehicle := _new_button("BUY SECOND MATATU  KSh 12,000")
	vehicle.pressed.connect(_buy_vehicle)
	vehicle.custom_minimum_size = Vector2(120, 36)
	layout.add_child(vehicle)
	var refuel := _new_button("REFUEL +40%  KSh 600")
	refuel.pressed.connect(_refuel)
	refuel.custom_minimum_size = Vector2(120, 36)
	layout.add_child(refuel)
	var fit_engine := _new_button("FIT ENGINE UPGRADE")
	fit_engine.pressed.connect(_fit_engine)
	fit_engine.custom_minimum_size = Vector2(120, 36)
	layout.add_child(fit_engine)
	var fit_tyres := _new_button("FIT TYRE UPGRADE")
	fit_tyres.pressed.connect(_fit_tyres)
	fit_tyres.custom_minimum_size = Vector2(120, 36)
	layout.add_child(fit_tyres)
	var close := _new_button("CLOSE MARKET")
	close.pressed.connect(_toggle_market)
	close.custom_minimum_size = Vector2(120, 36)
	layout.add_child(close)
	_update_market_text()

func _toggle_market() -> void:
	market_open = not market_open
	market_panel.visible = market_open
	_update_market_text()

func _update_market_text() -> void:
	if not is_instance_valid(market_text):
		return
	market_text.text = "MA3 BUSINESS MARKET\nCash: KSh %d  •  Fleet: %d\nRoute: %s\nStock: Tyres %d | Engines %d | Rims %d\nUpgrades: Engine Lv.%d | Tyres Lv.%d\nBest distance: %d m\nBuy stock to resell, or fit parts to improve your matatu." % [cash, fleet, route_name, parts_stock["Tyres"], parts_stock["Engine"], parts_stock["Rims"], engine_level, tyre_level, int(best_distance)]

func _refuel() -> void:
	if fuel >= 99.0:
		message_label.text = "TANK IS ALREADY FULL."
		return
	if cash < 600:
		message_label.text = "REFUELLING COSTS KSh 600."
		return
	cash -= 600
	fuel = minf(100.0, fuel + 40.0)
	_update_market_text()
	coin_label.text = "COINS  %d   •   CASH KSh %d" % [coins, cash]
	message_label.text = "FUEL RESTORED. READY FOR THE NEXT ROUTE."
	_save_progress()

func _buy_part(part: String, price: int) -> void:
	if cash < price:
		message_label.text = "NOT ENOUGH CASH — keep driving to earn."
		return
	cash -= price
	parts_stock[part] += 1
	_update_market_text()
	coin_label.text = "COINS  %d   •   CASH KSh %d" % [coins, cash]
	message_label.text = part.to_upper() + " STOCK PURCHASED."
	_save_progress()

func _sell_parts() -> void:
	var total := 0
	for part in parts_stock:
		var value := {"Tyres": 1050, "Engine": 4400, "Rims": 1550}[part]
		total += parts_stock[part] * value
		parts_stock[part] = 0
	if total == 0:
		message_label.text = "NO PARTS IN STOCK TO SELL."
		return
	cash += total
	reputation += 2
	_update_market_text()
	coin_label.text = "COINS  %d   •   CASH KSh %d" % [coins, cash]
	message_label.text = "PARTS SOLD — YOU RECEIVED KSh %d." % total
	_save_progress()

func _buy_vehicle() -> void:
	if cash < 12000:
		message_label.text = "A SECOND MATATU COSTS KSh 12,000."
		return
	cash -= 12000
	fleet += 1
	reputation += 5
	_update_market_text()
	coin_label.text = "COINS  %d   •   CASH KSh %d" % [coins, cash]
	message_label.text = "FLEET EXPANDED! %d MATATUS OWNED." % fleet
	_save_progress()

func _fit_engine() -> void:
	if parts_stock["Engine"] < 1:
		message_label.text = "BUY AN ENGINE FIRST."
		return
	parts_stock["Engine"] -= 1
	engine_level += 1
	_update_market_text()
	message_label.text = "ENGINE FITTED! TOP SPEED INCREASED."
	_save_progress()

func _fit_tyres() -> void:
	if parts_stock["Tyres"] < 1:
		message_label.text = "BUY TYRES FIRST."
		return
	parts_stock["Tyres"] -= 1
	tyre_level += 1
	_update_market_text()
	message_label.text = "PERFORMANCE TYRES FITTED! STEERING IMPROVED."
	_save_progress()

func _save_progress() -> void:
	var data := ConfigFile.new()
	data.set_value("career", "cash", cash)
	data.set_value("career", "reputation", reputation)
	data.set_value("career", "fleet", fleet)
	data.set_value("career", "best_distance", best_distance)
	data.set_value("career", "engine_level", engine_level)
	data.set_value("career", "tyre_level", tyre_level)
	data.set_value("career", "parts_stock", parts_stock)
	data.set_value("career", "challenge_score", challenge_score)
	data.save("user://ma3_kenya_save.cfg")

func _load_progress() -> void:
	var data := ConfigFile.new()
	if data.load("user://ma3_kenya_save.cfg") != OK:
		return
	cash = int(data.get_value("career", "cash", cash))
	reputation = int(data.get_value("career", "reputation", reputation))
	fleet = int(data.get_value("career", "fleet", fleet))
	best_distance = float(data.get_value("career", "best_distance", 0.0))
	engine_level = int(data.get_value("career", "engine_level", 0))
	tyre_level = int(data.get_value("career", "tyre_level", 0))
	var saved_parts: Variant = data.get_value("career", "parts_stock", parts_stock)
	if saved_parts is Dictionary:
		parts_stock = saved_parts
