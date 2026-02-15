# Office Cabin Digital Twin

Interactive single-room digital twin demo built with React, TypeScript, and React Three Fiber.

## What this project does

This app renders a stylized 3D office cabin and lets you control three devices:

- `fan_01` (ceiling fan)
- `light_01` (pendant lights)
- `ac_01` (wall AC unit)

You can interact with devices from both:

- the left control panel
- direct clicks on objects in the 3D scene

The UI also simulates live room telemetry:

- temperature
- CO2

Sensor values are updated on a timed loop, and the AC setpoint is constrained to `16-27C`.

## Tech stack

- React 18 + TypeScript
- Vite 5
- Three.js via `@react-three/fiber` and `@react-three/drei`
- Vitest + Testing Library

## Getting started

### Prerequisites

- Node.js 18+ (or Bun)

### Install dependencies

Using Bun:

```bash
bun install
```

Using npm:

```bash
npm install
```

### Run in development

Using Bun:

```bash
bun run dev
```

Using npm:

```bash
npm run dev
```

Open the local URL shown by Vite (typically `http://localhost:5173`).

## Available scripts

- `dev`: Start Vite dev server
- `build`: Type-check and create production build
- `preview`: Preview production build locally
- `test`: Run test suite once
- `test:watch`: Run tests in watch mode

## Project structure

```text
src/
  components/
    ControlPanel.tsx      # device controls + metrics UI
  config/
    deviceMap.ts          # device metadata
  state/
    twinStore.ts          # state model + reducer
    twinStore.test.ts     # reducer tests
  three/
    RoomScene.tsx         # 3D scene composition
    devices/
      Fan.tsx
      LightFixture.tsx
      AcUnit.tsx
  App.tsx                 # app shell + mock sensor loop
```

## Interaction model

- Clicking a device card selects it.
- Clicking `Turn On/Turn Off` toggles the device.
- Clicking a 3D device toggles the same state as panel actions.
- Hovering a 3D device updates status text.
- Light intensity and fan rotation visually reflect power state.
- AC chip in scene reflects setpoint when on, and `OFF` when off.

## Testing

Run:

```bash
bun run test
```

or

```bash
npm run test
```

Current tests cover reducer behavior for:

- device toggling
- AC setpoint clamping
- hover state updates

## Build for production

```bash
bun run build
bun run preview
```

(Equivalent npm commands also work.)
