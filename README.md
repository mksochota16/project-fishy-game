# Fishy Lagoon

A cartoon aquarium game for phones (landscape), built as a plain-JavaScript web app with no build step and no dependencies. All art and audio are generated in code.

What's in it: 76 fish species (56 in the shop, 20 rare ones bred under special conditions, including hybrids and Mythic fish), colour morphs and shinies, happiness, friendship and tricks, 13 minigames, helpers (creatures, machines and gadgets), a Fishdex, a page with all your fish, family trees, customers who order special fish, a fish hospital, day and night, eight tank themes, six kinds of special water, daily tasks, visitors and contests, across 50 levels.

- Design: [`game-design.md`](game-design.md) (source of truth), original brief in [`project-idea.md`](project-idea.md)
- Plan: [`docs/implementation-plan.md`](docs/implementation-plan.md)

## Run locally

```bash
python3 tools/devserver.py 8000
```

(`python3 -m http.server 8000 --bind 0.0.0.0` also works; the dev server only adds no-cache headers and a helper for headless screenshots.)

- On this computer: http://localhost:8000
- On a phone on the same Wi-Fi: `http://<computer-ip>:8000` (find the IP with `hostname -I`)

Over plain `http://` on your Wi-Fi the game is fully playable, but the browser will not let it install as an app or work offline. Those need HTTPS (see below).

## Put it online (install as an app, offline play)

Any static HTTPS host works; nothing needs to be built. For example:

- **GitHub Pages:** push the repo, then Settings → Pages → deploy from the `main` branch root. This repo is set up for it: `https://mksochota16.github.io/project-fishy-game/`.
- **Netlify / Cloudflare Pages:** drag the project folder into the dashboard, or connect the repo with no build command.

Then open the site on the phone:

- **iPhone / iPad (Safari):** Share → Add to Home Screen. The installed app is exempt from Safari's 7-day website-data cleanup, which is what keeps the save safe long term. The game also suggests this itself after a few minutes of play.
- **Android (Chrome):** the game offers an Install button, or use the browser menu → Install app.

When you change files, bump `VERSION` in `sw.js` so installed copies pick up the new version cleanly.

## Saves

- Autosaved every 10 s, after important actions, and when the app is hidden or closed.
- Two copies (IndexedDB and a localStorage mirror) plus 3 rolling hourly backups, restorable in Settings.
- Export/Import a `.json` save file from Settings (iOS uses the share sheet → Save to Files).
- A friendly reminder to export a backup appears every few days.

## Android app (APK)

`tools/build_apk.sh` builds `dist/fishy-lagoon.apk` with only the Android SDK, a JDK and Python 3 + Pillow: no Gradle, Node or Android Studio. The app is a full-screen WebView that serves the game from inside the APK, so it never needs the internet.

```
./tools/build_apk.sh
adb install -r dist/fishy-lagoon.apk      # phone connected with USB debugging on
```

Or copy the APK to the phone and open it (allow "install unknown apps" for your file manager).

- **Keep `~/.android/fishy-lagoon.keystore`.** The first build creates this signing key. Every update must be signed with the same key to install over the old app. Without it you'd have to uninstall, which deletes the save (export a backup first).
- Each build gets a higher version code, so reinstalling keeps the save.
- Inside the app, Export opens Android's "Save as" picker, Import opens the file picker, and the Back button closes the open panel or dialog first.
- The game pauses (hunger included) while the app is in the background.
- The source is in `android/`: `AndroidManifest.xml` and `MainActivity.java`. Launcher icons come from `icons/icon-512.png`.

## Development URL options

General:

- `?debug`: FPS counter and on-screen error messages
- `?speed=60`: hunger, health, growth and eggs run 60× faster
- `?sim=N`: simulate N seconds before showing the tank
- `?fresh`: start a new game in memory without touching your real save (read-only session)
- `?feedAt=x,y`, `?select=i`, `?tool=feed`, `?settings`: set up a scene
- `?tutorial`: show the tutorial (it runs by itself for brand-new players)
- `?sw` / `?nosw`: the service worker is skipped on localhost unless `?sw` is given; `?nosw` unregisters it
- `?hold=N` (dev server only): delay the load event by N ms so headless screenshots capture the booted game
- `?notrans`: turn off CSS transitions (headless screenshots)

Sandbox helpers (only together with `?fresh`):

- `level=N`, `coins=N`, `spawn=species[:growth[:m|f[:shiny|m1|m2]]],...`, `treasures`, `items`, `foods`
- `fishCap=N`, `helpers=id:tier,...`, `sick=finrot,spots,...`, `clean=N`, `happy=N`, `friend=N`, `boost=plankton,,mussels` (stat food per fish), `hall=species,...` (statues in the Hall of fame), `bellaTrip[=go|N]` (a parcel waits; she leaves at once; N souvenirs), `ff=N` (fast-forward N seconds of play)
- `shop[=fish|decor|food|tank|helpers]`, `bag`, `collection[=hall]`, `pairs`, `fishdex[=speciesId]`, `play[=games|daily|contests]`, `decorate`, `decorAll[=type,...]`, `theme=arctic`
- `minigame=id[:seconds]` with `mgDemo` (a fake finger plays), `hour=H` (force the clock for day and night), `visitor=chest|school|storm|baby|merchant` (+ `merchantOpen`), `contest=beauty|speed|tricks`
- `court` (last two fish start courting), `pairing`, `selectLast`, `statsDemo`, `askInstall`, `askBackup`
- `dragTest`, `tutTest`: scripted checks for decorate dragging and the tutorial flow

## Tests

Open http://localhost:8000/tests/tests.html in a browser. Tests use their own storage and never touch your save. `tests/gallery.html`, `tests/gallery3.html` (`?all=1`, `?rare=1`, `&shiny=1`) show fish art; `tests/decor-gallery.html` shows every decoration.
