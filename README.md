# Waffle Wheels

A small 3D car racing game in the browser. Three.js, no build step.

## Run

```bash
cd projects/waffle-wheels
npx serve .          # or: python3 -m http.server 8080
```

Open the printed local URL in a browser.

## Controls

- W / Up: accelerate
- S / Down: brake, then reverse
- A D / Left Right: steer (eases in and self-centers)
- Space: handbrake
- R: reset to start

## Features

- Corgi monster truck with big wheels, ears and a tail
- Lap checkpoints; each completed lap is a new level with a "ding" and
  more obstacles (trash cans, stone pillars, broken parachutes)
- Yellow ramps launch you into the air
- Green arch: ding + temporary boost. Red arch: "womp womp" + slow
- Overhead finish banner, buildings and pedestrians kept off the road
- Solid collisions with buildings, trees, people, posts and barriers —
  the car bounces off, and ramp jumps can clear low objects
- All sounds synthesized with WebAudio

Stay on the road — grass slows you down. Your best lap is shown top right.

## Test

```bash
node --test test/
```
