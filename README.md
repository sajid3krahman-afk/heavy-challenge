# Heavy Challenge HQ

A 3D virtual office built with three.js. No build step.

## Run
    python3 -m http.server 4173
Then open http://localhost:4173

## Where to change things
- `js/characters.js`: people, their tasks, looks and poses (`CONF`, `POSES`)
- `js/world.js`: rooms, furniture, lighting
- `js/pool.js`: pool physics, rules and shot choice
- `js/main.js`: daily routines, camera, team panel
- `index.html`: layout and styling

Statuses and XP are simulated. Nothing is connected to real task data or saved between visits.
