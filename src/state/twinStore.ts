export type DevicePower = 'on' | 'off';
export type DeviceId = 'fan_01' | 'light_01' | 'ac_01';

export interface FanState {
  power: DevicePower;
}

export interface LightState {
  power: DevicePower;
  intensity: number;
}

export interface AcState {
  power: DevicePower;
  setpoint: number;
}

export interface CommandAckSnapshot {
  status: 'accepted' | 'rejected';
  deviceId?: DeviceId;
  power?: DevicePower;
  setpoint?: number;
}

export interface TwinState {
  devices: {
    fan_01: FanState;
    light_01: LightState;
    ac_01: AcState;
  };
  sensors: {
    temperature: number;
    lux: number;
  };
  ui: {
    hoveredObjectId: DeviceId | null;
    selectedDeviceId: DeviceId | null;
    commandError: string | null;
  };
}

export type TwinAction =
  | { type: 'toggle_device'; deviceId: DeviceId }
  | { type: 'set_ac_setpoint'; deviceId: 'ac_01'; setpoint: number }
  | { type: 'set_hover'; objectId: DeviceId | null }
  | { type: 'select_device'; deviceId: DeviceId }
  | { type: 'set_sensor_values'; temperature: number; lux: number }
  | { type: 'apply_command_ack'; ack: CommandAckSnapshot }
  | { type: 'set_command_error'; message: string | null };

const MIN_AC_SETPOINT = 16;
const MAX_AC_SETPOINT = 27;

export function createInitialTwinState(): TwinState {
  return {
    devices: {
      fan_01: { power: 'off' },
      light_01: { power: 'off', intensity: 0 },
      ac_01: { power: 'off', setpoint: 23 }
    },
    sensors: {
      temperature: 24.2,
      lux: 560
    },
    ui: {
      hoveredObjectId: null,
      selectedDeviceId: 'fan_01',
      commandError: null
    }
  };
}

function togglePower(value: DevicePower): DevicePower {
  return value === 'on' ? 'off' : 'on';
}

function clampSetpoint(value: number): number {
  return Math.min(MAX_AC_SETPOINT, Math.max(MIN_AC_SETPOINT, Math.round(value)));
}

function normalizeLightState(value: { power: DevicePower; intensity?: number }): LightState {
  const nextIntensity =
    typeof value.intensity === 'number' ? value.intensity : value.power === 'on' ? 1.25 : 0;

  return {
    power: value.power,
    intensity: nextIntensity
  };
}

function applyPowerState(state: TwinState, deviceId: DeviceId, power: DevicePower): TwinState {
  if (deviceId === 'fan_01') {
    return {
      ...state,
      devices: {
        ...state.devices,
        fan_01: { power }
      }
    };
  }

  if (deviceId === 'light_01') {
    return {
      ...state,
      devices: {
        ...state.devices,
        light_01: normalizeLightState({ power })
      }
    };
  }

  return {
    ...state,
    devices: {
      ...state.devices,
      ac_01: {
        ...state.devices.ac_01,
        power
      }
    }
  };
}

export function twinReducer(state: TwinState, action: TwinAction): TwinState {
  switch (action.type) {
    case 'toggle_device': {
      if (action.deviceId === 'fan_01') {
        return {
          ...state,
          devices: {
            ...state.devices,
            fan_01: { power: togglePower(state.devices.fan_01.power) }
          }
        };
      }

      if (action.deviceId === 'light_01') {
        const nextPower = togglePower(state.devices.light_01.power);
        return {
          ...state,
          devices: {
            ...state.devices,
            light_01: {
              power: nextPower,
              intensity: nextPower === 'on' ? 1.25 : 0
            }
          }
        };
      }

      return {
        ...state,
        devices: {
          ...state.devices,
          ac_01: {
            ...state.devices.ac_01,
            power: togglePower(state.devices.ac_01.power)
          }
        }
      };
    }

    case 'set_ac_setpoint': {
      return {
        ...state,
        devices: {
          ...state.devices,
          ac_01: {
            ...state.devices.ac_01,
            setpoint: clampSetpoint(action.setpoint)
          }
        }
      };
    }

    case 'set_hover': {
      return {
        ...state,
        ui: {
          ...state.ui,
          hoveredObjectId: action.objectId
        }
      };
    }

    case 'select_device': {
      return {
        ...state,
        ui: {
          ...state.ui,
          selectedDeviceId: action.deviceId
        }
      };
    }

    case 'set_sensor_values': {
      return {
        ...state,
        sensors: {
          temperature: action.temperature,
          lux: action.lux
        }
      };
    }

    case 'apply_command_ack': {
      if (action.ack.status !== 'accepted' || !action.ack.deviceId || !action.ack.power) {
        return state;
      }

      let nextState = applyPowerState(state, action.ack.deviceId, action.ack.power);
      if (action.ack.deviceId === 'ac_01' && typeof action.ack.setpoint === 'number') {
        nextState = {
          ...nextState,
          devices: {
            ...nextState.devices,
            ac_01: {
              ...nextState.devices.ac_01,
              setpoint: clampSetpoint(action.ack.setpoint)
            }
          }
        };
      }
      return nextState;
    }

    case 'set_command_error': {
      return {
        ...state,
        ui: {
          ...state.ui,
          commandError: action.message
        }
      };
    }

    default: {
      return state;
    }
  }
}
