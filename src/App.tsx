import { useEffect, useReducer } from 'react';
import { ControlPanel } from './components/ControlPanel';
import { RoomScene } from './three/RoomScene';
import { createInitialTwinState, twinReducer, type DeviceId } from './state/twinStore';

const SENSOR_WAVE_CYCLE_MS = 16000;
const HOVER_LABEL_BY_ID: Record<DeviceId, string> = {
  fan_01: 'Ceiling fan selected',
  light_01: 'Pendant light selected',
  ac_01: 'Wall AC selected'
};

function useMockSensors() {
  const [state, dispatch] = useReducer(twinReducer, undefined, createInitialTwinState);

  useEffect(() => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const phase = (elapsed % SENSOR_WAVE_CYCLE_MS) / SENSOR_WAVE_CYCLE_MS;
      const temperature = 23.5 + Math.sin(phase * Math.PI * 2) * 1.3;
      const co2 = 610 + Math.cos(phase * Math.PI * 2) * 55;
      dispatch({ type: 'set_sensor_values', temperature, co2 });
    }, 2000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  return { state, dispatch };
}

export default function App() {
  const { state, dispatch } = useMockSensors();

  const statusText = state.ui.hoveredObjectId
    ? HOVER_LABEL_BY_ID[state.ui.hoveredObjectId]
    : 'Single-room digital twin. Click any device to preview behavior.';

  const handleToggle = (deviceId: DeviceId) => {
    dispatch({ type: 'toggle_device', deviceId });
    dispatch({ type: 'select_device', deviceId });
  };

  const handleHover = (deviceId: DeviceId | null) => {
    dispatch({ type: 'set_hover', objectId: deviceId });
  };

  return (
    <div className="app-shell">
      <div className="grain" aria-hidden="true" />
      <ControlPanel
        state={state}
        onSelect={(deviceId) => dispatch({ type: 'select_device', deviceId })}
        onToggle={handleToggle}
        onSetAcSetpoint={(setpoint) => dispatch({ type: 'set_ac_setpoint', deviceId: 'ac_01', setpoint })}
      />

      <section className="scene-wrap" aria-label="3D digital twin room">
        <div className="status-pill">{statusText}</div>
        <RoomScene state={state} onToggleDevice={handleToggle} onHoverDevice={handleHover} />
      </section>
    </div>
  );
}
