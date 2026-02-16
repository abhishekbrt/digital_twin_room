import { describe, expect, it } from 'vitest';
import { createInitialTwinState, twinReducer } from './twinStore';

describe('twinReducer', () => {
  it('sets AC setpoint inside allowed range', () => {
    const initial = createInitialTwinState();

    const cooled = twinReducer(initial, { type: 'set_ac_setpoint', deviceId: 'ac_01', setpoint: 18 });
    const clamped = twinReducer(cooled, { type: 'set_ac_setpoint', deviceId: 'ac_01', setpoint: 30 });

    expect(cooled.devices.ac_01.setpoint).toBe(18);
    expect(clamped.devices.ac_01.setpoint).toBe(27);
  });

  it('highlights hovered object and clears hover', () => {
    const initial = createInitialTwinState();
    const hovered = twinReducer(initial, { type: 'set_hover', objectId: 'fan_01' });
    const cleared = twinReducer(hovered, { type: 'set_hover', objectId: null });

    expect(hovered.ui.hoveredObjectId).toBe('fan_01');
    expect(cleared.ui.hoveredObjectId).toBeNull();
  });

  it('updates sensors from raw sensor topic values', () => {
    const initial = createInitialTwinState();

    const updated = twinReducer(initial, {
      type: 'set_sensor_values',
      temperature: 25.7,
      lux: 711
    });

    expect(updated.sensors.temperature).toBe(25.7);
    expect(updated.sensors.lux).toBe(711);
  });

  it('applies accepted device ack to device states', () => {
    const initial = createInitialTwinState();

    const fanOn = twinReducer(initial, {
      type: 'apply_command_ack',
      ack: {
        status: 'accepted',
        deviceId: 'fan_01',
        power: 'on'
      }
    });

    const lightOn = twinReducer(fanOn, {
      type: 'apply_command_ack',
      ack: {
        status: 'accepted',
        deviceId: 'light_01',
        power: 'on'
      }
    });

    expect(fanOn.devices.fan_01.power).toBe('on');
    expect(lightOn.devices.light_01.power).toBe('on');
    expect(lightOn.devices.light_01.intensity).toBe(1.25);
  });

  it('does not change state on rejected ack', () => {
    const initial = createInitialTwinState();

    const next = twinReducer(initial, {
      type: 'apply_command_ack',
      ack: {
        status: 'rejected',
        deviceId: 'fan_01',
        power: 'on'
      }
    });

    expect(next.devices.fan_01.power).toBe('off');
  });

  it('stores and clears command errors', () => {
    const initial = createInitialTwinState();
    const errored = twinReducer(initial, { type: 'set_command_error', message: 'Command rejected' });
    const cleared = twinReducer(errored, { type: 'set_command_error', message: null });

    expect(errored.ui.commandError).toBe('Command rejected');
    expect(cleared.ui.commandError).toBeNull();
  });
});
