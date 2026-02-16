import { describe, expect, it } from 'vitest';
import { parseCommandAck, parsePublishCommandMessage, parseSensorReading } from './bridgeProtocol';

describe('bridgeProtocol', () => {
  it('parses sensor readings from MQTT payload shape', () => {
    const reading = parseSensorReading({
      sensors: {
        dht11_temp_c: 26.4,
        lm393_lux: 412.7
      }
    });

    expect(reading).toEqual({
      temperature: 26.4,
      lux: 412.7
    });
  });

  it('rejects malformed sensor payload', () => {
    const reading = parseSensorReading({
      sensors: {
        dht11_temp_c: 'hot',
        lm393_lux: 400
      }
    });

    expect(reading).toBeNull();
  });

  it('parses accepted command ack payload', () => {
    const ack = parseCommandAck({
      requestId: 'req-1',
      status: 'accepted',
      deviceId: 'fan_01',
      power: 'on',
      receivedAt: '2026-02-16T13:00:00Z'
    });

    expect(ack).toEqual({
      requestId: 'req-1',
      status: 'accepted',
      deviceId: 'fan_01',
      power: 'on',
      receivedAt: '2026-02-16T13:00:00Z'
    });
  });

  it('parses frontend publish command messages', () => {
    const command = parsePublishCommandMessage({
      type: 'publish_command',
      payload: {
        requestId: 'req-2',
        deviceId: 'ac_01',
        power: 'on',
        setpoint: 22,
        source: 'frontend',
        sentAt: '2026-02-16T13:01:00Z'
      }
    });

    expect(command).toEqual({
      requestId: 'req-2',
      deviceId: 'ac_01',
      power: 'on',
      setpoint: 22,
      source: 'frontend',
      sentAt: '2026-02-16T13:01:00Z'
    });
  });

  it('rejects invalid publish command messages', () => {
    const command = parsePublishCommandMessage({
      type: 'publish_command',
      payload: {
        requestId: 'req-2',
        deviceId: 'unknown_device',
        power: 'on',
        source: 'frontend',
        sentAt: '2026-02-16T13:01:00Z'
      }
    });

    expect(command).toBeNull();
  });
});
