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

Add `?debug` to the URL for an FPS counter.
