# MA3 KENYA

**A Kenyan matatu driving, racing and transport-business game.**

MA3 KENYA is a Godot 4.3 3D prototype. The current build focuses on a playable arcade-driving loop and a small single-player career economy.

## Current prototype features

- Procedurally generated 3D road, mountain silhouettes and forest roadside scenery.
- Player-controlled matatu with keyboard and on-screen touch controls.
- Traffic obstacles and collectible coins.
- Speed, distance, fuel and nitro meters.
- Hold **Shift** on keyboard to use nitro; it recharges while not boosting.
- Route-completion cash rewards and a sequence of Kenyan-inspired routes.
- In-game parts market: buy tyres, engines and rims, then resell stock for a higher in-game price.
- Fit purchased engines to raise top speed and tyres to improve steering response.
- Buy additional matatus to grow the in-game fleet.
- Local career save for cash, reputation, fleet, parts inventory, upgrades and best distance.

## Run it

1. Install Godot **4.3 or newer** from the official Godot website.
2. Clone or download this repository.
3. Open the project folder in Godot.
4. Press **F6** or **F5** to run the main scene.

### Controls

| Action | Keyboard | Touch |
|---|---|---|
| Steer | A / D or arrow keys | LEFT / RIGHT |
| Accelerate | W / Up | ACCELERATE |
| Brake | S / Down | BRAKE |
| Nitro | Hold Shift | Keyboard in this prototype |
| Market | Tap MARKET / GARAGE | MARKET / GARAGE |
| Restart | Tap RESTART | RESTART |

## Important status

This is an actively developed **prototype**, not yet a finished commercial game. The current vehicle, traffic and scenery are procedural placeholder meshes. It is single-player and has not yet been packaged as an Android or browser release. Online multiplayer, cloud accounts, live leaderboards, voice/music assets, professional vehicle models, detailed open-world towns, police pursuit missions and production monetisation are future milestones.

All cash and trading are fictional in-game currency only. There are no real-money trades, betting or M-Pesa payments.

## Quality checks

GitHub Actions runs a headless Godot editor import/parse check on pushes and pull requests. A successful check verifies project import and script parsing; it does not replace playtesting on Android or desktop.

## Roadmap

1. Validate and tune driving, touch controls, collisions and save/load.
2. Add a proper 3D matatu model, wheel animation, engine sounds and road feel.
3. Build distinct Nairobi, Rift Valley, forest and mountain route environments.
4. Add police pursuit, stunt challenges, passenger route missions and streamer challenge mode.
5. Add Android and Web export pipelines and test on real devices.
6. Explore online leaderboards and multiplayer after the core game is stable.


## December 2026 driving-engine upgrade

The browser build now includes:
- Speed-sensitive steering with lateral momentum, tyre-grip damping, acceleration, braking and nitro response.
- A suspension/jump response and wheel rotation linked to vehicle speed.
- Traffic collision checks based on actual distance and lane overlap; near misses award points instead of causing false crashes.
- Police pursuit pressure that can close distance, intercept the player, or be escaped by opening a gap.
- Lower render resolution, disabled real-time shadows and reduced antialiasing on phone-sized/mobile devices; desktop keeps a higher quality profile.
- Route scenery, collectible points, route progression and local career saves remain in place.

### Asset and release honesty

The player vehicle is still a custom procedural Three.js Nganya-inspired 3D mesh, now with additional front route signage, windshield trim, roof rails, wheel-arch trim, side fleet badges, mudflaps and chrome body details. This improves the drivable mesh but does not make it an artist-authored photorealistic asset. It is not yet a downloaded, artist-authored, photogrammetry-quality Kenyan matatu GLB. The Sketchfab “Kenyan Bus/Nganya” model by oluocharnold2005 is CC BY, but its listing explicitly says it has no textures or interior; it still needs a proper asset import/rigging and visual QA pass before replacing the player vehicle. Do not describe the current procedural vehicle as that artist's model.

The game has not yet passed physical Android-device performance and gameplay testing. GitHub Actions checks validate the project/build, not real-world touch feel, frame rate or visual quality.

### Streamer challenge modes (browser build)

- Classic Run: complete the selected route and build a score.
- Police Survival: police pursuit begins immediately.
- Stunt Frenzy: more ramps, higher stunt rewards and stronger near-miss scoring.
- 90-Second Time Trial: score as much as possible before the timer ends.

These are single-player modes. The current career record is saved locally on the device; it is not a global leaderboard and does not synchronize between players.


## December 16, 2026 browser-game upgrades

- Nairobi-style roadside stage shelters and utility poles; mountain/forest routes now add roadside guardrails.
- Traffic vans use lane changes and simple player-aware avoidance rather than only moving in fixed lanes.
- Police pursuit now predicts player lateral movement and adjusts interception speed.
- Pause/resume controls and automatic pause when the browser tab is hidden.
- Global leaderboard client and a Garage Operations Supabase SQL migration are included.

### Enable the global leaderboard

1. Open the existing **Garage Operations** Supabase project (project ID `ptluwoeogfkqavhspdjj`); do not create another project.
2. Run `supabase/ma3_leaderboard.sql` in the Supabase SQL Editor.
3. Enable **Anonymous Sign-Ins** under Supabase Authentication providers/settings.
4. Copy the project's publishable/anon key from Project Settings → API into `MA3_SUPABASE_ANON_KEY` in `supabase-config.js`. The URL is already set to the existing Garage Operations project.
5. Never put a service-role key in this browser repository.

The leaderboard uses an anonymous Supabase Auth session, public score reads, and RLS that only allows a signed-in session to insert scores for its own user ID. This is a first online leaderboard foundation, not cheat-proof ranking: client-generated scores can still be manipulated. A trusted server-side score-validation function is required before competitive prize play.

### Professional Nganya asset status

The current player vehicle remains the procedural, drivable Three.js model. The free Sketchfab “Kenyan Bus/Nganya” by oluocharnold2005 is CC BY but the creator says it has no textures or interior; Sketchfab's authenticated download flow is needed to obtain the model file. It is therefore not falsely represented as integrated. A production-ready artist-created Nganya still needs a textured, detailed model file with commercial-use rights, then import, wheel-node mapping, collision setup and in-game QA. The browser build now has richer roadside assets and improved traffic/police behaviours, but it is not photorealistic and has not been tested on a physical Android device.
