import { describe, expect, it } from 'vitest';
import { createInitialTwinState, twinReducer } from './twinStore';

describe('twinReducer', () => {
  it('toggles fan and light devices', () => {
    const initial = createInitialTwinState();

    const fanOn = twinReducer(initial, { type: 'toggle_device', deviceId: 'fan_01' });
    const lightOn = twinReducer(fanOn, { type: 'toggle_device', deviceId: 'light_01' });

    expect(fanOn.devices.fan_01.power).toBe('on');
    expect(lightOn.devices.light_01.power).toBe('on');
  });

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
});
