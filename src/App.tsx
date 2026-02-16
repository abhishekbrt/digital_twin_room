import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { ControlPanel } from './components/ControlPanel';
import { RoomScene } from './three/RoomScene';
import {
  createDeviceCommand,
  createTwinBridgeClient,
  publishDeviceCommand,
  readTwinBridgeConfig,
  type TwinBridgeClient,
  type TwinConnectionStatus
} from './services/twinBridge';
import { createInitialTwinState, twinReducer, type DeviceId, type DevicePower } from './state/twinStore';

const HOVER_LABEL_BY_ID: Record<DeviceId, string> = {
  fan_01: 'Ceiling fan selected',
  light_01: 'Pendant light selected',
  ac_01: 'Wall AC selected'
};

function getDevicePower(statePower: DevicePower): DevicePower {
  return statePower === 'on' ? 'off' : 'on';
}

function powerByDevice(state: ReturnType<typeof createInitialTwinState>, deviceId: DeviceId): DevicePower {
  if (deviceId === 'fan_01') {
    return state.devices.fan_01.power;
  }
  if (deviceId === 'light_01') {
    return state.devices.light_01.power;
  }
  return state.devices.ac_01.power;
}

export default function App() {
  const [state, dispatch] = useReducer(twinReducer, undefined, createInitialTwinState);
  const [mqttEnabled, setMqttEnabled] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<TwinConnectionStatus>('disconnected');
  const clientRef = useRef<TwinBridgeClient | null>(null);
  const bridgeConfig = useMemo(readTwinBridgeConfig, []);

  useEffect(() => {
    if (!mqttEnabled) {
      const existing = clientRef.current;
      if (existing) {
        existing.close();
      }
      clientRef.current = null;
      setConnectionStatus('disconnected');
      dispatch({ type: 'set_command_error', message: null });
      return;
    }

    const client = createTwinBridgeClient(bridgeConfig, {
      onSensorReading: (reading) => {
        dispatch({ type: 'set_sensor_values', temperature: reading.temperature, lux: reading.lux });
      },
      onCommandAck: (ack) => {
        dispatch({ type: 'apply_command_ack', ack });
        if (ack.status === 'rejected') {
          dispatch({ type: 'set_command_error', message: ack.reason ?? 'Device command rejected by bridge' });
        } else {
          dispatch({ type: 'set_command_error', message: null });
        }
      },
      onConnectionChange: (nextStatus) => {
        setConnectionStatus(nextStatus);
      },
      onError: (message) => {
        dispatch({ type: 'set_command_error', message });
      }
    });

    clientRef.current = client;
    return () => {
      clientRef.current = null;
      client.close();
    };
  }, [bridgeConfig, mqttEnabled]);

  const sendDeviceCommand = (deviceId: DeviceId, nextPower: DevicePower, setpoint?: number) => {
    const client = clientRef.current;
    if (!client || !client.isConnected()) {
      dispatch({ type: 'set_command_error', message: 'MQTT is not connected. Command not sent.' });
      return;
    }

    const command = createDeviceCommand({
      deviceId,
      power: nextPower,
      setpoint
    });

    publishDeviceCommand(client, command, (message) => {
      dispatch({ type: 'set_command_error', message });
    });
    dispatch({ type: 'set_command_error', message: null });
  };

  const statusText = state.ui.commandError
    ? `Command issue: ${state.ui.commandError}`
    : state.ui.hoveredObjectId
      ? HOVER_LABEL_BY_ID[state.ui.hoveredObjectId]
      : mqttEnabled
        ? 'Single-room digital twin connected to live MQTT.'
        : 'Local simulation mode. Enable MQTT from the bottom-left button.';

  const handleToggle = (deviceId: DeviceId) => {
    const nextPower = getDevicePower(powerByDevice(state, deviceId));
    dispatch({ type: 'select_device', deviceId });

    if (!mqttEnabled) {
      dispatch({ type: 'toggle_device', deviceId });
      return;
    }

    const setpoint = deviceId === 'ac_01' ? state.devices.ac_01.setpoint : undefined;
    sendDeviceCommand(deviceId, nextPower, setpoint);
  };

  const handleHover = (deviceId: DeviceId | null) => {
    dispatch({ type: 'set_hover', objectId: deviceId });
  };

  const handleSetAcSetpoint = (setpoint: number) => {
    if (!mqttEnabled) {
      dispatch({ type: 'set_ac_setpoint', deviceId: 'ac_01', setpoint });
      return;
    }

    sendDeviceCommand('ac_01', state.devices.ac_01.power, setpoint);
  };

  return (
    <div className="app-shell">
      <div className="grain" aria-hidden="true" />
      <ControlPanel
        state={state}
        onSelect={(deviceId) => dispatch({ type: 'select_device', deviceId })}
        onToggle={handleToggle}
        onSetAcSetpoint={handleSetAcSetpoint}
        connectionStatus={connectionStatus}
        commandError={state.ui.commandError}
      />

      <section className="scene-wrap" aria-label="3D digital twin room">
        <div className="status-pill">{statusText}</div>
        <RoomScene state={state} onToggleDevice={handleToggle} onHoverDevice={handleHover} />
      </section>

      <button
        type="button"
        className={`mqtt-fab ${mqttEnabled ? 'on' : 'off'}`}
        onClick={() => setMqttEnabled((prev) => !prev)}
      >
        {mqttEnabled ? 'Disconnect MQTT' : 'Connect MQTT'}
      </button>
    </div>
  );
}
