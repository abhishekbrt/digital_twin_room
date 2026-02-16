import { DEVICE_MAP } from '../config/deviceMap';
import type { DeviceId, TwinState } from '../state/twinStore';

interface ControlPanelProps {
  state: TwinState;
  onSelect: (deviceId: DeviceId) => void;
  onToggle: (deviceId: DeviceId) => void;
  onSetAcSetpoint: (setpoint: number) => void;
  connectionStatus: 'connecting' | 'connected' | 'disconnected';
  commandError: string | null;
}

function getPowerState(state: TwinState, deviceId: DeviceId) {
  switch (deviceId) {
    case 'fan_01':
      return state.devices.fan_01.power;
    case 'light_01':
      return state.devices.light_01.power;
    case 'ac_01':
      return state.devices.ac_01.power;
    default:
      return 'off';
  }
}

function connectionStatusLabel(status: 'connecting' | 'connected' | 'disconnected'): string {
  if (status === 'connected') {
    return 'MQTT Connected';
  }
  if (status === 'connecting') {
    return 'MQTT Connecting';
  }
  return 'MQTT Disconnected';
}

export function ControlPanel({
  state,
  onSelect,
  onToggle,
  onSetAcSetpoint,
  connectionStatus,
  commandError
}: ControlPanelProps) {
  return (
    <aside className="control-panel" aria-label="Digital twin controls">
      <header>
        <p className="eyebrow">Office Cabin Twin</p>
        <h1>Single Room Twin</h1>
        <p className={`connection-state ${connectionStatus}`}>{connectionStatusLabel(connectionStatus)}</p>
        {commandError ? (
          <p className="command-error" role="alert">
            {commandError}
          </p>
        ) : null}
      </header>

      <section className="metrics">
        <article>
          <p>Temperature</p>
          <strong>{state.sensors.temperature.toFixed(1)}C</strong>
        </article>
        <article>
          <p>Light Level</p>
          <strong>{Math.round(state.sensors.lux)} lux</strong>
        </article>
      </section>

      <section>
        <p className="section-title">Devices</p>
        <ul className="device-list">
          {DEVICE_MAP.map((device) => {
            const isSelected = state.ui.selectedDeviceId === device.id;
            const powerState = getPowerState(state, device.id);

            return (
              <li key={device.id}>
                <button
                  type="button"
                  className={`device-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => onSelect(device.id)}
                >
                  <span>
                    <b>{device.label}</b>
                    <small>{device.description}</small>
                  </span>
                  <span className={`power ${powerState}`}>{powerState.toUpperCase()}</span>
                </button>

                <button type="button" className="action-button" onClick={() => onToggle(device.id)}>
                  {powerState === 'on' ? 'Turn Off' : 'Turn On'}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="ac-controls">
        <p className="section-title">AC Setpoint</p>
        <label htmlFor="ac-setpoint" className="slider-label">
          Target: {state.devices.ac_01.setpoint}C
        </label>
        <input
          id="ac-setpoint"
          type="range"
          min={16}
          max={27}
          value={state.devices.ac_01.setpoint}
          onChange={(event) => onSetAcSetpoint(Number(event.target.value))}
        />
      </section>
    </aside>
  );
}
