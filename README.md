# Totem GT Electric, owner app

Expo SDK 58, React Native 0.88, TypeScript, Expo Router. One code base for iOS, Android and the web.
This project is the design reference from Totem: screens, components, fonts, theme and pictures are final; the data layer is a simulation to be replaced by the gateway.

## Run
Node 22 or later (the GitHub build uses 22; it was last built locally with 24).
```
npm ci                  # installs the exact versions of package-lock.json
npx expo start          # then i, a or w for iOS, Android, web
npx tsc --noEmit        # type check
```
Every native module is from the Expo SDK 58 set (added with `npx expo install`). To judge motion and smoothness, use a release or development build on a real phone (`npx expo run:ios --configuration Release`, `npx expo run:android --variant release`, or EAS): a debug build and the web preview are slower than the app.

## The package
This folder travels as one zip made by `python -I tools/pack.py` (Python 3, standard library only; it writes `TotemGTElectric-app-<date>.zip` on the Desktop). The zip leaves out `node_modules`, builds, caches and the archive of earlier sources, and adds `docs/`: the method, the diary and the design tokens, which in Totem's repository live one folder up. The public mirror on GitHub (`tools/publish.py`) has the same files: both read the list in `tools/files.py`.

## Try it on a phone: GitHub Pages
The web version is published from this repository by `.github/workflows/pages.yml` at every push to `main`: it type-checks, exports the web app under `/<repository name>/` (`app.config.js` reads `EXPO_BASE_URL`), copies `index.html` to `404.html` so every address of the app opens, and deploys to GitHub Pages.

1. Once, in the repository on GitHub: Settings, Pages, Source: **GitHub Actions**.
2. Open `https://<owner>.github.io/<repository>/` on the phone. On iPhone, Share, Add to Home Screen: it opens full screen like an app (`public/index.html`, `public/manifest.json`).

To check a build the way Pages serves it, before pushing: export with `EXPO_BASE_URL=/AppGTElectric` into `dist-pages/`, then `node tools/serve_pages.mjs dist-pages /AppGTElectric 8104`.

Inside Totem's working repository this folder is `app/totem-app`; `python -I tools/publish.py "message"` mirrors it into a clone of `ThatsSteve/AppGTElectric` (Desktop/AppGTElectric), commits and pushes.

## Read first
- **`CHANGELOG.md`**: what changed since the Expo project of 7 December 2026, newest first.
- **`CONTROLS.md`: what every control shows and does, which touches are commands to the car (four methods), which are readings, which are test only; the two graphics and which is in use.
- `docs/METODO.md` (Italian): the aim of the app, the reason and the measured criterion of each choice (principles A1 to A78), the assumptions still to confirm. In Totem's repository: `../METODO.md`.
- `docs/DIARIO.md` (Italian): what changed at each round and why. In Totem's repository: `../DIARIO.md`.

## Structure
| Path | What it is |
|---|---|
| `src/vehicle/types.ts` | **The contract with the car**: `VehicleState` (the signals the gateway gives) and `VehicleClient` (subscribe, and the four commands: `setHeat`, `setAc`, `setAcPower`, `setLimits`) |
| `src/vehicle/simulated.ts` | A model of the car implementing the contract, for the demonstration. Its `demo…` methods are test only and are not part of the contract |
| `src/vehicle/VehicleProvider.tsx` | Where the client is created: the one line to change to link the real car. One store of readings outside React; `liveWhileInView(Screen)` re-renders only the screen in view. `ACCESS`: an owner sees only the car of their chassis number; this build is Totem's test access to every car |
| `src/app/(tabs)/` | The four tabs: `index` (Drive: two dials, Start, gear, drive mode, battery), `charging` (Battery: charger lock, chargers, temperatures, cells), `climate` (dial, heater, A/C), `car` (My car: the car, its state, specification, The making of, Development) |
| `src/app/` | Pages opened over the tabs: `modes` (Drive modes), `readings` (Live readings), `build` (The making of), `settings` |
| `src/ui/gauges.tsx` | The half-circle dials: fine lines from the figure outward, scale outside (`Dial`, `SpeedGauge`, `AmpGauge`, `ClimateGauge`) |
| `src/ui/controls.tsx` | The drawn controls: Start, gear selector, drive mode selector, A/C knob, battery bar |
| `src/ui/glyphs.tsx` | Drawn signs: charger lock, charging socket, lamps, thermometer, cells |
| `src/ui/parts.tsx` | The light behind Drive, the head of the pages, the confirmation sheet, the entry movement |
| `src/ui/kit.tsx` | Text voices, groups and rows, buttons, segmented control, stepper, the rolling counter |
| `src/ui/dash.tsx` | **The second graphic, "Dashboard"** (appearance only, off by default): see `CONTROLS.md`, "The two graphics" |
| `src/ui/prefs.tsx` | Preferences kept on the phone, including `look` (which graphic) |
| `src/ui/theme.ts` | Tokens: space, radii, type scale, the font cuts, light and dark palettes, and the durations of motion (`motion`, `arrive`). Mirrors `docs/tokens.json` (in Totem's repository `../kit/tokens.json`) |
| `src/ui/loop.ts` | Endless ambient movements (breaths, sparks): `Animated` with the native driver on the phone, CSS animations on the web |
| `src/ui/skin.ts`, `build.ts` | Per car: photographs, the metal of the controls (`trim`), the build sheet |
| `src/ui/Development.tsx` | The test panel at the foot of My car (leaves with the simulated client) |
| `src/ui/TabBar.tsx`, `Screen.tsx` | Floating tab bar; screen with fixed top bar, one scroll view and the battery band |
| `assets/fonts/` | Static cuts of Fraunces (SIL OFL): Text, Small, Display, Title (weight 600), Figure, Italic; D-DIN (SIL OFL) for the instruments |
| `assets/img/` | Photographs of the cars; `cad/` holds renders of the real parts, kept as reference for the drawn controls and not shown in the app |
| `tools/` | `overlap.js`: the test of the dials (run in the page on six phone formats); `pack.py`: the zip for the developers; `publish.py`: mirrors this folder to the public repository; `files.py`: the list of files both send; the others built the pictures |
| `docs/` | In the package and in the public mirror only: `METODO.md`, `DIARIO.md` (Italian), `tokens.json` |
| `_archivio/` | In Totem's repository only, not in the package: the sources before each round (`src-v15` to `src-v18`). Nothing is deleted there: superseded files go here |

## Rules for the build
- Fraunces for text; D-DIN only for the instruments (figures, the letters of the selectors, the two keys of Drive, the heater's segments). Monochrome frame in a light and a dark theme; red and blue only in the instruments, with a meaning (power and heat, regeneration and cold).
- Every control and sign is **drawn by the app** on the outline of the real part, with one light and the metal of the car on show. No rendered part, no logo, no shadow.
- The app commands only the climate and the limits of the drive modes. Start, gear, drive mode and the charger are shown, never commanded; in the demonstration they answer the touch through `demo…` methods (test only).
- A state is always written in words as well as drawn ("Locked", "Car ready", "Charging at 6.6 kW").
- Animation (round 18, `docs/METODO.md` A78):
  - durations come only from `motion` in `theme.ts`: `tap` 90 ms for a press, `quick` 220 ms for a small change of state, `move` 300 ms for a panel or dialog, `show` 600 ms for what the car announces (switching on, a level filling);
  - every response to a touch uses `arrive` (fast start, soft landing) and starts at once, with no delay;
  - on the phone: `Animated` with the native driver, and `react-native-reanimated` for the dials, so nothing animates on the JavaScript thread;
  - on the web, where there is no native thread: ambient loops are CSS animations (`loop.ts`), and the dials and the light of the current follow each reading with CSS transitions;
  - every animation answers a gesture or shows a true state, and Reduce Motion stops all of it.
- Nothing jumps: panels keep fixed heights whatever their state; figures roll in fixed slots.
- No control under 44 by 44 points. Haptics on every step (`expo-haptics`). Keep `allowFontScaling` on.
- The dials are checked with `tools/overlap.js` on 360 × 640, 375 × 667, 360 × 800, 390 × 844, 412 × 915 and 430 × 932: no numeral touches another, a mark or the figure; Drive needs no scrolling.
- What the app shows comes from the contract; a value worked out from signals is marked "derived" there. A new signal enters the contract only once Revive confirms the car gives it.
- Photographs are never cropped through the bodywork and no text stands on the bodywork.
- Reasons and measured criteria for each choice: `../METODO.md`.
