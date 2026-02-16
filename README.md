# Office Cabin Digital Twin

This project runs with a local TypeScript backend bridge:

1. Backend connects to Raspberry Pi MQTT over TCP (`1883`).
2. Backend exposes WebSocket to UI (`ws://localhost:8081` by default).
3. Frontend sends commands to backend and receives sensor/ACK updates from backend.

## Expected UI Behavior

- Temperature and Lux cards update from sensor messages.
- Device visuals (fan/light/AC) follow accepted ACK messages.
- If command is rejected, UI shows an error message.
- MQTT connection status is visible: connecting/connected/disconnected.

## Prerequisites

- Node.js 18+
- Raspberry Pi Mosquitto broker reachable from this machine on TCP `1883`

## Step-by-Step Run

## 1) Configure `.env`

```bash
cd /home/abhishek/CODES/final_year_project
cp .env.example .env
```

Edit `.env`:

```bash
VITE_TWIN_BRIDGE_WS_URL=ws://127.0.0.1:8081
MQTT_HOST=<RASPBERRY_PI_IP>
MQTT_PORT=1883
MQTT_SENSOR_TOPIC=home/pi/sensors/all
MQTT_COMMAND_TOPIC=home/pi/commands/device
MQTT_ACK_TOPIC=home/pi/commands/device/ack
BRIDGE_WS_PORT=8081
```

Replace `<RASPBERRY_PI_IP>` with your Pi LAN IP.

## 2) Install dependencies

```bash
cd /home/abhishek/CODES/final_year_project
npm install
```

## 3) Start backend bridge

```bash
npm run backend:start
```

Keep this terminal running.

## 4) Start frontend

In a second terminal:

```bash
npm run dev
```

Open the URL shown by Vite (usually `http://localhost:5173`).

## 5) Verify end-to-end

- Frontend should show `MQTT Connected`.
- Sensor cards should change as Pi publishes data.
- Clicking manual controls should publish commands and update visuals on ACK.

## Useful Dev Commands

- Run tests:

```bash
npm run test
```

- Build production bundle:

```bash
npm run build
```

- Build backend only:

```bash
npm run backend:build
```

- Preview production bundle:

```bash
npm run preview
```

## Common Issues

- `MQTT Disconnected` in frontend:
  - Verify backend is running (`npm run backend:start`)
  - Verify `VITE_TWIN_BRIDGE_WS_URL` matches backend host/port
- No sensor updates:
  - Verify `.env` values for `MQTT_HOST` and `MQTT_PORT`
  - Check broker topic stream:
  - `mosquitto_sub -h <RASPBERRY_PI_IP> -p 1883 -t 'home/pi/#' -v`
- Commands sent but visuals not changing:
  - Frontend waits for ACK topic updates
  - Check ACK traffic on your `MQTT_ACK_TOPIC`
- Network issues:
  - Ensure frontend can reach backend WebSocket port (`8081` by default)
