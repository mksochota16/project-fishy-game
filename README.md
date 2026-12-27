# Fishy Lagoon

A cartoon aquarium game for phones (landscape), built as a plain-JavaScript web app with no build step.

- Design: [`game-design.md`](game-design.md) (source of truth), original brief in [`project-idea.md`](project-idea.md)
- Plan: [`docs/implementation-plan.md`](docs/implementation-plan.md)

## Run locally

```bash
python3 tools/devserver.py 8000
```

(`python3 -m http.server 8000 --bind 0.0.0.0` also works; the dev server only adds a helper for headless screenshots.)

- On this computer: http://localhost:8000
- On a phone on the same Wi-Fi: `http://<computer-ip>:8000` (find the IP with `hostname -I`)

## Development URL options

- `?debug`: FPS counter and on-screen error messages
- `?speed=60`: hunger, health and growth run 60× faster
- `?sim=N`: simulate N seconds before showing the tank
- `?fresh`: start a new game in memory without touching your real save
- `?feedAt=x,y`, `?select=i`, `?tool=feed`, `?settings`: set up a scene for screenshots
- `?hold=N` (dev server only): delay the page's load event by N ms so headless screenshots capture the booted game

## Tests

Open http://localhost:8000/tests/tests.html in a browser. Tests use their own storage and never touch your save.
