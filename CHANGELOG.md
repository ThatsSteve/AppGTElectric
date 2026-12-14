# Changes

What changed in the app since the Expo project sent on 7 December 2026, newest first. The full record, with the reason and the measured criterion of every choice, is in Italian in `docs/DIARIO.md` (the diary) and `docs/METODO.md` (the method; principles A1 to A80).

## Round 20, 14 December 2026: one graphic

- The trial graphic "Dashboard" (metal plates, framed dials, carbon ground) is dropped: Totem keeps the Modern graphic only. `src/ui/dash.tsx`, the `look` preference and the Interface switch in Development are gone, so every screen has one layout.
- Unused imports and one unused component removed: `tsc --noUnusedLocals` is clean.

## Round 19, 14 December 2026: finish

- **Dials:** every dial has 14 lines, a whole number of pixels apart (3 px on a 390 px phone), counted from the outer edge; speed, current and climate now match (`LINES` in `src/ui/gauges.tsx`).
- **Tab bar:** labels from 11 to 12 px (`type.tab`).
- **Battery bar:** the red reserve runs straight into the white charge, with no gap.
- **A/C power:** the stepper has no title; the temperature is the value and the power under it is larger (`Stepper` without `title` in `src/ui/kit.tsx`).
- **My car:** larger greeting and name, the photograph without the fades round it, chassis and paint only in Settings; The making of shows only the number of photographs.

## Round 18, 9 December 2026: motion

The animations felt heavy and slow to answer. They now answer at once and cost the JavaScript thread almost nothing.

- **One set of durations** (`motion` in `src/ui/theme.ts`, mirrored in `docs/tokens.json`):
  - `tap` 90 ms: the press of a control;
  - `quick` 220 ms: a small change of state;
  - `move` 300 ms: a panel or dialog;
  - `show` 600 ms: what the car announces, such as switching on or a level filling.

  Every response to a touch uses the `arrive` curve (fast start, soft landing). Nothing waits before it starts.
- **Time from touch to rest:**
  - changing tab: 560 to 220 ms;
  - pressing a key: 380 to 90 ms;
  - the gear lever: 560 to 220 ms;
  - opening My car: 1400 to 600 ms;
  - the dial sweep on switching on: 1550 to 1050 ms.
- **New `src/ui/loop.ts`** for endless ambient movements: the breath of a light, the sparks of a drive mode.
  - On iOS and Android they stay `Animated` with the native driver.
  - On the web they are CSS animations, run by the browser's compositor.
- **On the web, the dials and the light of the current follow each reading with a CSS transition** of the same 500 ms. On the phone they use Reanimated and the native driver, as before.
- **Measured on the web build, Drive at rest:** about 8,400 writes to the page per second before (style and SVG attributes rewritten at every frame), 16 after. Climate and My car went from about 290 to 0.

## 9 December 2026: wider dials, no redline, no sign on the current

- **Dials:** they take the whole width of the phone, 8 px from each edge (12 px with the Dashboard frame, since removed), up to 440 px. The scale is 8 % larger, so it fills its box.
- **Redline removed:** no red end of scale on the speedometer or on the ammeter.
- **No + or − on the current:** the colour tells drawing (red) from recovering (blue).
- **Gear selector:** drawn at 0.86 of the room of the other controls, a little smaller. The lever is centred on its bar.

## Round 17: the second graphic, "Dashboard" (removed in round 20), and this documentation

- **Two graphics, one app:** `src/ui/dash.tsx` adds a second graphic. It has metal-edged plates with screws, framed dials, ringed keys and carbon on the ground.
  - Same screens, controls and calls as the default graphic, "Modern".
  - Chosen in My car, Development, Interface. Totem will keep one; how to remove the other is in `CONTROLS.md`.
- **`CONTROLS.md`:** what every control shows and does, and which touches are real commands.

## Rounds 15 and 16: drawn controls and new dials

- **Drawn controls:** Start, the gear selector (thick bar and T lever, D N R), the drive mode selector (D N A), the A/C knob and the battery bar are drawn by the app in the metal of each car. Only the switch rows of Settings keep a rendered toggle (`CONTROL.toggle` in `src/ui/skin.ts`).
- **Dials:** fine lines from the figure out to the edge, lit up to the reading. Marks and numerals stand outside the lines.
- **The Drive light:** an ember in the colour of the drive mode, a wave when the mode changes, sparks, and a light that follows the current.
- **Pages:** Drive modes (limits of each mode) and Live readings.

## Rounds 7 to 14: a read-only app, built on the car's real signals

- **The contract (`src/vehicle/types.ts`)** now holds only the signals the car gives:
  - `on`, gear R N D, speed, pack current with the limits of each mode, the 400 V stop button;
  - battery and motor temperatures, the 12 V battery, isolation;
  - the single-phase and CCS chargers, with the charger lock;
  - climate: heater 0, 1, 2 and the A/C with its power.
- **Four commands, no others:** `setHeat`, `setAc`, `setAcPower` and `setLimits`. Start, gear, drive mode and the charger are shown, never commanded.
  - Removed: door locks, lights, tyres, position, departure time, charge limit, starting and stopping a charge.
- **Four tabs:** Drive (the first screen), Battery, Climate and My car.
- **Instruments:** figures and selector letters use D-DIN (SIL OFL, in `assets/fonts/`). All other text stays in Fraunces.
- **Publishing:** the web version is published on GitHub Pages at every push (`.github/workflows/pages.yml`).

## Still to confirm with Totem and Revive

Listed at the end of `CONTROLS.md`: the end of the speed scale, the cap of Advanced Efficiency (800 A assumed), and the 10 % reserve. The animations have been measured in the web build only: please check them on a real iPhone and Android phone in your build.
