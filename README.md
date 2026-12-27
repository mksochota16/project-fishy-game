# Fishy Lagoon

A cartoon aquarium game for phones (landscape), built as a plain-JavaScript web app with no build step.

- Design: [`game-design.md`](game-design.md) (source of truth), original brief in [`project-idea.md`](project-idea.md)
- Plan: [`docs/implementation-plan.md`](docs/implementation-plan.md)

## Run locally

```bash
python3 -m http.server 8000 --bind 0.0.0.0
```

- On this computer: http://localhost:8000
- On a phone on the same Wi-Fi: `http://<computer-ip>:8000` (find the IP with `hostname -I`)

## Development URL options

- `?debug`: FPS counter and on-screen error messages
- `?speed=60`: hunger, health and growth run 60× faster
- `?sim=N`: simulate N seconds before showing the tank
- `?feedAt=x,y`, `?select=i`, `?tool=feed`: set up a scene for screenshots

## Tests

Open http://localhost:8000/tests/tests.html in a browser.
