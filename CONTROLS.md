# What every control does

For the developers who will link the app to the car, and for any agent working in this repository.
State of 9 December 2026 (round 17). Source of truth for the signals: `src/vehicle/types.ts`.

## The three kinds of touch

| Kind | What it is | Where it goes |
|---|---|---|
| **Command** | The app changes something in the car | A method of `VehicleClient` (`src/vehicle/types.ts`). There are four: `setHeat`, `setAc`, `setAcPower`, `setLimits`. Nothing else is sent to the car |
| **Reading** | The app shows what the car reports | A field of `VehicleState`, delivered by `client.subscribe` |
| **Test only** | In the demonstration a touch changes the simulated car, to show the states and their animations | A `demo…` method of `SimulatedVehicle` (`src/vehicle/simulated.ts`). These are **not** in the contract. Screens detect them with `'demoSetGear' in client`; with the real client those touches are off or open a page |

To link the real car: implement `VehicleClient` and create it in `src/vehicle/VehicleProvider.tsx` (the one line that makes the client). No screen changes. The Development panel and every `demo…` call go away with the simulated client.

## Drive (`src/app/(tabs)/index.tsx`)

| Control | Shows (reading) | Touch with the real car | Touch in the demonstration (test only) |
|---|---|---|---|
| Speed dial | `speedKmh` | none | none |
| Amps dial | `packA` (drawn to the right and red, recovered to the left and blue); scale end and red blocks from `POWER_CAP_A`, `drive.powerA`, `drive.regenA` | none | none |
| Start | `on` | none: the car is started in the car | `demoSetUse('driving' or 'parked')` |
| Gear selector D N R | `gear` | none: the gear is chosen in the car | `demoSetGear`, D to N to R |
| Drive mode selector D N A | `drive.mode` | opens Drive modes | `demoSetMode`, Dynamic to Normal to Advanced Efficiency |
| Live readings | | opens `/readings` | the same |
| Drive modes | | opens `/modes` | the same |
| Battery bar | `soc`, `charger.status` | none | none |
| Light behind the screen | `on`, `drive.mode`, `packA` | none | none. Appearance only (`DriveLight` in `src/ui/parts.tsx`) |

## Drive modes (`src/app/modes.tsx`)

| Control | Shows | Touch with the real car | Demonstration |
|---|---|---|---|
| Drive mode selector at the head | `drive.mode` | none: it only shows the mode. **There is no `setMode` in the contract**; if Totem wants the mode chosen from the app, the gateway must offer it and it enters `VehicleClient` | `demoSetMode`, next mode |
| A mode's card | `drive.limits[mode]` | opens its settings | the same |
| Power, minus and plus | `drive.limits[mode].powerA` | **Command**: `setLimits(mode, { powerA })`, steps of 50 A, from `POWER_MIN_A` (300) to `POWER_CAP_A[mode]` (1200, 1200, 800: the 800 A of Advanced Efficiency is an assumption to confirm) | the same call on the simulated car |
| Regen brake, minus and plus | `drive.limits[mode].regenA` | **Command**: `setLimits(mode, { regenA })`, steps of 10 A, 0 to `REGEN_MAX_A` (200) | the same |

Holding a minus or plus key repeats the step every 110 ms after 300 ms: one command per step.

## Live readings (`src/app/readings.tsx`)
Readings only: `speedKmh`, `packA`, `gear`, `drive.mode`, `hv`, `motorC`, `batteryC`, `isolationKohm`, `packV`, `auxV`. Close returns to Drive.

## Battery (`src/app/(tabs)/charging.tsx`)

| Control | Shows | Real car | Demonstration |
|---|---|---|---|
| Charger lock panel | `charger.pin` (locked, unlocked, error) while plugged; unlocked when unplugged. The advice under it is chosen from `charger.status`, `charger.pin`, `gear`, `on` | none | cycles unplugged, plugged, charging, pin error (`demoSetUse`, `demoSetPinError`) |
| Single phase charger, CCS charger | `charger.single`, `charger.ccs` | none | `demoSetSource`, `demoSetUse` |
| 400 V stop button | `hv` | none | `demoSetUse` |
| Battery temperature | `batteryC` | none | `demoSetBatteryC`: 27°, 48°, 12° |
| Battery voltage | `packV`, `soc` | none | `demoSetSoc`: 75 %, 22 %, 8 % |
| Cells and modules | `cellsV`, `cellsPerModule` | folds and unfolds | the same |
| This session | `charger.kw`, `charger.addedKwh`, `charger.minutesToFull`, `charger.source`, `historyKw` (the chart), `packA` | none | none |
| Line above the battery bar | `charger.status`, `charger.kw` (Unplugged, Plugged in, Charging at x kW) | none | none |

The app never starts or stops a charge and never moves the pin.

## Climate (`src/app/(tabs)/climate.tsx`)

| Control | Shows | Touch (real car and demonstration alike) |
|---|---|---|
| Dial, dragged | `climate.heat`, `climate.ac`, `climate.acPowerPct`, `climate.airC` | **Commands**: left half `setHeat(1 or 2)`, centre off, right half `setAc(true)` and `setAcPower(5 to 100, steps of 5)` |
| Heater: Off, Heat 1, Heat 2 | `climate.heat` | **Command** `setHeat(0, 1, 2)`. Heater and A/C exclude each other: the app sends `setAc(false)` first when the A/C is on |
| A/C knob | `climate.ac` | **Command** `setAc(on)`; sends `setHeat(0)` first when the heater is on |
| A/C power, minus and plus | `climate.acPowerPct`, shown as the air temperature it gives (derived: 25° at 0 %, 16° at 100 %) | **Command** `setAcPower(pct)` |

## My car (`src/app/(tabs)/car.tsx`) and The making of (`src/app/build.tsx`)
Readings: `car.name`, `car.owner`, `car.chassis`, `car.paint`, and one line each for Drive, Battery and Climate that opens that tab. The specification, the photographs and the build sheet are fixed content of the app (`src/ui/skin.ts`, `src/ui/build.ts`), not signals. Nothing here commands the car.

## Settings (`src/app/settings.tsx`)
Kept on the phone only (`src/ui/prefs.tsx`, AsyncStorage key `totem-prefs-1`): theme, text size, kilometres or miles, Celsius or Fahrenheit, reduced motion, which notifications. Nothing is sent to the car. The two notifications (charging complete, charging stopped) are a preference only: no notification is scheduled yet.

## Development panel (`src/ui/Development.tsx`, foot of My car)
Test only, to be removed with the simulated client: Interface (the two graphics, below), car on show, state of the car, gear, drive mode, charger, charger lock, speed of time.

## The two graphics

| | Modern | Dashboard |
|---|---|---|
| Status | **In use**: the default (`prefs.look === 'modern'`) | Alternative under evaluation by the owner (round 17) |
| What it is | Black ground, plain cards, glass tab bar | The same screens made as a piece of the dashboard: plates with a bevelled metal edge, hex screws, instruments in a metal binnacle, metal keys, carbon ground, the car's number engraved on the plate of the Drive controls |
| Code | Everything outside `src/ui/dash.tsx` | `src/ui/dash.tsx` and its use sites (`useLook`, `Carbon`, `Screws`, `Binnacle`, `Engraving`) |
| Chosen in | My car, Development, Interface | the same |

Both wear the same screens, controls, positions and calls: the graphic is appearance only, and nothing in `dash.tsx` reads or commands the car. When the owner chooses one, the other is removed: to drop Dashboard delete `dash.tsx`, its use sites and the `look` preference; to make it the only one, set the default in `prefs.tsx` and remove the switch.

## Appearance only (no signal, no command behind it)
The light behind Drive and its sparks; the binnacles, screws, carbon and engraving of the Dashboard graphic; the opening movement of each screen; the metal colour of the controls (`trim` in `src/ui/skin.ts`, one per car, read from the photographs); the photographs and "The making of". None of these needs anything from the gateway except `car.id` to pick the car's skin.

## Assumptions the gateway team should confirm
Listed with their status in `../METODO.md` ("Ipotesi", in Italian): the 800 A cap of Advanced Efficiency, the limits being writable from the app for all three modes, the red end of the current scale from 1000 A, the derived air temperature of the A/C.
