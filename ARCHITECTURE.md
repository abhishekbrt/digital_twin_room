# Architecture (Frontend + Backend Bridge)

This project now uses a backend bridge between UI and MQTT.

## 1. Big Picture

1. Backend (`backend/mqttWsBridgeServer.ts`) connects to Raspberry Pi MQTT over TCP.
2. Backend subscribes sensor and ACK topics.
3. Backend exposes WebSocket to frontend.
4. Frontend (`src/App.tsx`) talks only to backend WebSocket.

## 2. System Context

```text
Raspberry Pi MQTT Broker (TCP 1883)
  publishes sensors      -> MQTT_SENSOR_TOPIC
  publishes command ACK  -> MQTT_ACK_TOPIC
  consumes commands      <- MQTT_COMMAND_TOPIC

Backend Bridge (this repo)
  subscribes sensors + ACK via MQTT TCP
  publishes commands via MQTT TCP
  serves WebSocket for UI

Frontend (React + Three.js)
  receives sensor + ACK over WebSocket
  sends publish_command over WebSocket
```

## 3. Frontend Data Flow

## 3.1 Incoming sensor flow

1. Bridge sends `{ type: "sensor_reading", payload }`.
2. `src/services/twinBridge.ts` parses payload.
3. `src/App.tsx` dispatches `set_sensor_values`.
4. UI cards and 3D scene re-render.

## 3.2 Incoming ACK flow

1. Bridge sends `{ type: "command_ack", payload }`.
2. `src/services/twinBridge.ts` parses ACK.
3. `src/App.tsx` dispatches `apply_command_ack`.
4. Reducer updates device state only on `accepted` ACK.

## 3.3 Outgoing command flow

1. User toggles fan/light/AC or changes AC setpoint.
2. `src/App.tsx` creates command (`requestId`, `deviceId`, `power`, optional `setpoint`).
3. Frontend sends `{ type: "publish_command", payload }` to bridge.
4. Bridge publishes command to MQTT topic.
5. UI updates on ACK from broker path.

## 4. Main Modules

- `backend/bridgeProtocol.ts`: shared backend-side payload parsing/validation.
- `backend/mqttWsBridgeServer.ts`: MQTT client + WebSocket server bridge.
- `src/services/twinBridge.ts`: frontend WebSocket bridge client.
- `src/App.tsx`: orchestration between bridge events and reducer actions.
- `src/state/twinStore.ts`: single source of truth for devices, sensors, and UI state.

## 5. Connection Lifecycle

1. Frontend enables MQTT mode.
2. Frontend opens WebSocket to bridge (`VITE_TWIN_BRIDGE_WS_URL`).
3. Bridge reports MQTT status (`connecting`, `connected`, `disconnected`).
4. On broker reconnect/disconnect, bridge broadcasts status updates.
5. Frontend reflects current connection state in control panel.

## 6. Why This Design

- Browser no longer needs direct MQTT protocol support.
- Pi only needs standard MQTT TCP listener (`1883`), no MQTT WebSocket listener required.
- Validation and publish control stay in backend.
- UI remains ACK-driven, so state stays consistent with backend decisions.
