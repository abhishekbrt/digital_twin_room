export type DevicePower = 'on' | 'off';
export type DeviceId = 'fan_01' | 'light_01' | 'ac_01';

export interface SensorReading {
  temperature: number;
  lux: number;
}

export interface DeviceCommand {
  requestId: string;
  deviceId: DeviceId;
  power: DevicePower;
  setpoint?: number;
  source: 'frontend';
  sentAt: string;
}

export interface DeviceCommandAck {
  requestId?: string;
  status: 'accepted' | 'rejected';
  deviceId?: DeviceId;
  power?: DevicePower;
  setpoint?: number;
  reason?: string;
  receivedAt?: string;
}

export interface PublishCommandMessage {
  type: 'publish_command';
  payload: DeviceCommand;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toDeviceId(value: unknown): DeviceId | null {
  if (value === 'fan_01' || value === 'light_01' || value === 'ac_01') {
    return value;
  }
  return null;
}

function toDevicePower(value: unknown): DevicePower | null {
  if (value === 'on' || value === 'off') {
    return value;
  }
  return null;
}

export function parseSensorReading(value: unknown): SensorReading | null {
  if (!isRecord(value) || !isRecord(value.sensors)) {
    return null;
  }

  const temperature = Number(value.sensors.dht11_temp_c);
  const lux = Number(value.sensors.lm393_lux);
  if (!Number.isFinite(temperature) || !Number.isFinite(lux)) {
    return null;
  }

  return {
    temperature,
    lux
  };
}

export function parseCommandAck(value: unknown): DeviceCommandAck | null {
  if (!isRecord(value)) {
    return null;
  }

  if (value.status !== 'accepted' && value.status !== 'rejected') {
    return null;
  }

  const ack: DeviceCommandAck = { status: value.status };

  if (typeof value.requestId === 'string') {
    ack.requestId = value.requestId;
  }
  const deviceId = toDeviceId(value.deviceId);
  if (deviceId) {
    ack.deviceId = deviceId;
  }
  const power = toDevicePower(value.power);
  if (power) {
    ack.power = power;
  }

  const setpoint = Number(value.setpoint);
  if (Number.isFinite(setpoint)) {
    ack.setpoint = setpoint;
  }
  if (typeof value.reason === 'string') {
    ack.reason = value.reason;
  }
  if (typeof value.receivedAt === 'string') {
    ack.receivedAt = value.receivedAt;
  }

  return ack;
}

export function parsePublishCommandMessage(value: unknown): DeviceCommand | null {
  if (!isRecord(value) || value.type !== 'publish_command' || !isRecord(value.payload)) {
    return null;
  }

  const payload = value.payload;
  const deviceId = toDeviceId(payload.deviceId);
  const power = toDevicePower(payload.power);
  if (!deviceId || !power) {
    return null;
  }

  if (typeof payload.requestId !== 'string' || typeof payload.sentAt !== 'string' || payload.source !== 'frontend') {
    return null;
  }

  const command: DeviceCommand = {
    requestId: payload.requestId,
    deviceId,
    power,
    source: 'frontend',
    sentAt: payload.sentAt
  };

  if (deviceId === 'ac_01') {
    const setpoint = Number(payload.setpoint);
    if (Number.isFinite(setpoint)) {
      command.setpoint = Math.min(27, Math.max(16, Math.round(setpoint)));
    }
  }

  return command;
}
