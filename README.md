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
| `src/app/` | Routes. `(tabs)/index` (Overview), `charge`, `climate`, `battery`, then `car` (Your car: photographs, the making of, specification, care); `settings` opens as a modal |
| `src/vehicle/types.ts` | **The contract with the car**: `VehicleState` (charge, battery, climate, doors and locks, tyres, position, service) and the commands. A signal the car does not have is `null` and the app leaves it out. A command the car refuses rejects with `Refused` and its reason in words |
| `src/vehicle/simulated.ts` | A model of the car implementing the contract (cell voltage curve, charger efficiency, fast-charge taper, cabin heat balance with heater, compressor and fresh air, locks that answer after a delay). Replace with a gateway client implementing `VehicleClient` |
| `src/vehicle/VehicleProvider.tsx` | Where the client is created: the one line to change. `ACCESS`: an owner sees only the car of their chassis number; this build is Totem's test access to every car |
| `src/ui/theme.ts` | Tokens: space, radii, type scale, the five Fraunces cuts, light and dark palettes, motion |
| `src/ui/kit.tsx` | Text voices, grouped rows, buttons, stepper, segmented control, the toggle switch (17 frames), the level bar |
| `src/ui/Knob.tsx` | The climate knob: a sheet of 25 frames rendered in 3D, one per half degree |
| `src/ui/TopView.tsx` | The car seen from above: doors, bonnet, boot, charge socket, cabin, the lock on the roof, the four tyre pressures beside their wheels |
| `src/ui/Gallery.tsx` | The photographs of the car's shoot in two or three columns, opening full screen with Previous and Next |
| `src/ui/skin.ts` | The skin of each car: opening photograph (front three-quarter), gallery with descriptions, interior photograph, metal of the controls |
| `src/ui/TabBar.tsx`, `Screen.tsx` | Floating tab bar; screen with fixed top bar and one scroll view |
| `assets/fonts/` | Static cuts of Fraunces (SIL Open Font License): Text (opsz 16), Small (opsz 11), Display (opsz 144), Figure (weight 300, opsz 144), Italic (opsz 36, SOFT 50) |
| `assets/img/` | Photographs of the cars, the cars seen from above, the controls as sheets of 3D frames in two finishes, carbon twill tiles, the GT Electric script, the TOTEM wordmark |
| `tools/` | `blender_controls.py` models and renders the knob and the toggle in Blender (Cycles) from the geometry of Totem's CAD parts; `build_sprites.py` makes the frame sheets; `build_top_carbon.py` turns the top views and draws the carbon twill; `build_photos.py` and `build_gallery.py` make the photographs from Totem's archive; `serve_pages.mjs` and `publish.py` are for publishing (above). `render_controls.py` is the earlier flat version, superseded |

## Rules for the build
- Only Fraunces. Monochrome frame in a light and a dark theme; colour comes from the photographs of the car and its controls.
- The climate knob and the switches are **the real controls of the GT Electric seen straight on**, modelled in 3D in the metal of the owner's car: the temperature knob clicks over the car's own cold and warm scale; the toggle's lever points up for On and down for Off. Keep them as frame sheets; do not redraw them.
- Animation: React Native `Animated` throughout, `react-native-reanimated` for layout fades. Every animation answers a gesture or shows a true state.
- Overview opens with the car's name, a line of welcome and the GT Electric script, then the car's photograph as part of the ground; text never covers the car, and nothing moves with the scroll except the scroll itself.
- A state is always written in words as well ("On", "Charging on alternating current").
- Keep `allowFontScaling` on: text follows the size set on the phone, with limits per voice so figures do not break the layout.
- Every gesture has a button: the charge limit is dragged on the bar or changed with the stepper; the knob is turned or changed with the stepper; both answer VoiceOver and TalkBack increment and decrement.
- No control under 44 by 44 points. Haptics on every step (`expo-haptics`). Reduce Motion stops every animation.
- Stopping the charge and unlocking the car ask for confirmation (system alert on iOS and Android); locking does not. While the car confirms a command, the control says so.
- Photographs of the owner's own car may show the Alfa Romeo badges it was delivered with (internal app only, decision of 7 December 2026). Photographs are never cropped through the bodywork.
- Reasons and measured criteria for each choice: `../METODO.md`.
