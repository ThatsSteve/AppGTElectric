# Totem GT Electric, owner app

Expo SDK 58, React Native 0.88, TypeScript, Expo Router. One code base for iOS, Android and the web.
This project is the design reference from Totem: screens, components, fonts, theme and pictures are final; the data layer is a simulation to be replaced by the gateway.

## Run
```
npm install
npx expo start          # then i, a or w for iOS, Android, web
npx tsc --noEmit        # type check
```

## Try it on a phone: GitHub Pages
The web version is published from this repository by `.github/workflows/pages.yml` at every push to `main`: it type-checks, exports the web app under `/<repository name>/` (`app.config.js` reads `EXPO_BASE_URL`), copies `index.html` to `404.html` so every address of the app opens, and deploys to GitHub Pages.

1. Once, in the repository on GitHub: Settings, Pages, Source: **GitHub Actions**.
2. Open `https://<owner>.github.io/<repository>/` on the phone. On iPhone, Share, Add to Home Screen: it opens full screen like an app (`public/index.html`, `public/manifest.json`).

To check a build the way Pages serves it, before pushing: export with `EXPO_BASE_URL=/AppGTElectric` into `dist-pages/`, then `node tools/serve_pages.mjs dist-pages /AppGTElectric 8104`.

Inside Totem's working repository this folder is `app/totem-app`; `python -I tools/publish.py "message"` mirrors it into a clone of `ThatsSteve/AppGTElectric` (Desktop/AppGTElectric), commits and pushes.

## Structure
| Path | What it is |
|---|---|
| `src/vehicle/VehicleProvider.tsx` | One store of readings outside React; `liveWhileInView(Screen)` makes only the screen in view re-render, so animations stay fluid on the phone |
| `src/app/` | Routes. `(tabs)/index` (Overview), `drive` (dial, gear and mode selectors, isolation), `charging` (charger, connector pin, Electromaps), `battery` (charge, pack voltage, cells), `climate`, then `car` (Your car: photographs, the making of, specification, care); `settings` opens as a modal |
| `src/vehicle/types.ts` | **The contract with the car**, read only: `VehicleState` with the signals the gateway gives (gear, speed, drive mode with power and regeneration, state of charge, pack voltage and current, cell voltages, charger status, connector lock, AC or DC, charging power, minutes to full, heater, A/C, set temperature, A/C power) and the values derived from them. `VehicleClient` has only `getState` and `subscribe` |
| `src/vehicle/simulated.ts` | A model of the car implementing the contract (a 94-second drive in real time with road load and the limits of each drive mode, cell voltage curve, charger efficiency, fast-charge taper). Replace with a gateway client implementing `VehicleClient` |
| `src/vehicle/VehicleProvider.tsx` | Where the client is created: the one line to change. `ACCESS`: an owner sees only the car of their chassis number; this build is Totem's test access to every car |
| `src/ui/theme.ts` | Tokens: space, radii, type scale, the five Fraunces cuts, light and dark palettes, motion |
| `src/ui/kit.tsx` | Text voices, grouped rows, buttons, segmented control, the toggle switch (17 frames), the level bar, the share bar for percentages |
| `src/ui/Knob.tsx` | The climate knob: a sheet of 25 frames rendered in 3D, one per half degree; read only unless given `onChange` |
| `src/ui/drive.tsx` | P R N D with the engaged gear marked, the current meter (zero where electric cars put it: regeneration left, power right, ticks at the limits of the mode), the chart of the last 30 seconds |
| `src/ui/Gallery.tsx` | The photographs of the car's shoot in two or three columns, opening full screen with Previous and Next |
| `src/ui/skin.ts` | The skin of each car: opening photograph (front three-quarter), gallery with descriptions, interior photograph, metal of the controls |
| `src/ui/TabBar.tsx`, `Screen.tsx` | Floating tab bar; screen with fixed top bar and one scroll view |
| `assets/fonts/` | Static cuts of Fraunces (SIL Open Font License): Text (opsz 16), Small (opsz 11), Display (opsz 144), Figure (weight 300, opsz 144), Italic (opsz 36, SOFT 50) |
| `assets/img/` | Photographs of the cars, the cars seen from above, the controls as sheets of 3D frames in two finishes, carbon twill tiles, the GT Electric script, the TOTEM wordmark |
| `tools/` | `blender_controls.py` models and renders the knob and the toggle in Blender (Cycles) from the geometry of Totem's CAD parts; `build_sprites.py` makes the frame sheets; `build_top_carbon.py` turns the top views and draws the carbon twill; `build_photos.py` and `build_gallery.py` make the photographs from Totem's archive; `serve_pages.mjs` and `publish.py` are for publishing (above). `render_controls.py` is the earlier flat version, superseded |

## Rules for the build
- Only Fraunces. Monochrome frame in a light and a dark theme; colour comes from the photographs of the car and its controls.
- The climate knob and the switches are **the real controls of the GT Electric seen straight on**, modelled in 3D in the metal of the owner's car: the knob stands at the set temperature on the car's own cold and warm scale; the toggle's lever points up for On and down for Off. Keep them as frame sheets; do not redraw them.
- Animation: React Native `Animated` throughout, `react-native-reanimated` for layout fades. Every animation answers a gesture or shows a true state.
- Overview opens with the car's name, a line of welcome and the GT Electric script, then the car's photograph as part of the ground; text never covers the car, and nothing moves with the scroll except the scroll itself.
- A state is always written in words as well ("On", "Charging on alternating current", "Gear D, drive", "regenerating").
- Keep `allowFontScaling` on: text follows the size set on the phone, with limits per voice so figures do not break the layout.
- Nothing that looks like a control acts on the car: the knob and the toggles show the position of the switches in the car and are announced as pictures with their state.
- No control under 44 by 44 points. Haptics on every step (`expo-haptics`). Reduce Motion stops every animation.
- What the app shows comes from the list of signals in `../METODO.md`; a value worked out from them is marked "derived" in the contract. A new signal enters the contract only once Revive confirms the car gives it.
- Photographs of the owner's own car may show the Alfa Romeo badges it was delivered with (internal app only, decision of 7 December 2026). Photographs are never cropped through the bodywork.
- Reasons and measured criteria for each choice: `../METODO.md`.
