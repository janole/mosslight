# Mosslight

Cross a wooden bridge at sunset, jump the break in the forest path and climb into the ruined stone arch.

Open [index.html](index.html) directly in a desktop browser. The game draws its pixel art locally and plays offline. Watch the demonstration loop, or press a movement key to start a fresh crossing.

| Action | Keys |
| --- | --- |
| Move | Left and Right arrows or A and D |
| Jump | Space |
| Climb | Hold Up or W at the handholds on the left edge of the stone landing |
| Dash | Press Shift to burst in the direction you face |

A missed jump returns you to the bridge approach.

## Working on the game

Keep the project folder together and refresh the browser after editing. The same folder can be served by any static web server.

- Edit the route, platforms, climb zones and finish in `src/level.js`. The current demo follows that route in `src/movement.js`, alongside keyboard input and collisions.
- Draw terrain and vegetation in `src/scenery.js`, structures in `src/stonework.js`, character poses in `src/traveler.js`, and water, particles and the passing rain shower in `src/atmosphere.js`.
- The page and controls live in `index.html` and `style.css`. The page loads the scripts in dependency order. `src/canvas.js` sets up the drawing surface, and `src/main.js` draws each frame and runs the fixed-step simulation.
