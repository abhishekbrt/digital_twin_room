import type { DeviceId, DevicePower } from '../state/twinStore';

export type TwinConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export interface TwinBridgeConfig {
  wsUrl: string;
}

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

interface BridgeMessageBase {
  type: string;
}

interface MqttStatusMessage extends BridgeMessageBase {
  type: 'mqtt_status';
  status: TwinConnectionStatus;
}

interface SensorReadingMessage extends BridgeMessageBase {
  type: 'sensor_reading';
  payload: SensorReading;
}

interface CommandAckMessage extends BridgeMessageBase {
  type: 'command_ack';
  payload: DeviceCommandAck;
}

interface BridgeErrorMessage extends BridgeMessageBase {
  type: 'bridge_error';
  message: string;
}

type BridgeMessage = MqttStatusMessage | SensorReadingMessage | CommandAckMessage | BridgeErrorMessage;

export interface TwinBridgeHandlers {
  onSensorReading: (reading: SensorReading) => void;
  onCommandAck: (ack: DeviceCommandAck) => void;
  onConnectionChange: (status: TwinConnectionStatus) => void;
  onError: (message: string) => void;
}

export interface TwinBridgeClient {
  isConnected: () => boolean;
  close: () => void;
  publishCommand: (command: DeviceCommand, onError: (message: string) => void) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseBridgeMessage(value: unknown): BridgeMessage | null {
  if (!isRecord(value) || typeof value.type !== 'string') {
    return null;
  }

  if (value.type === 'mqtt_status') {
    if (value.status === 'connecting' || value.status === 'connected' || value.status === 'disconnected') {
      return {
        type: 'mqtt_status',
        status: value.status
      };
    }
    return null;
  }

  if (value.type === 'sensor_reading') {
    if (!isRecord(value.payload)) {
      return null;
    }
    const temperature = Number(value.payload.temperature);
    const lux = Number(value.payload.lux);
    if (!Number.isFinite(temperature) || !Number.isFinite(lux)) {
      return null;
    }

    return {
      type: 'sensor_reading',
      payload: {
        temperature,
        lux
      }
    };
  }

  if (value.type === 'command_ack') {
    if (!isRecord(value.payload) || (value.payload.status !== 'accepted' && value.payload.status !== 'rejected')) {
      return null;
    }

    const ack: DeviceCommandAck = {
      status: value.payload.status
    };
    if (typeof value.payload.requestId === 'string') {
      ack.requestId = value.payload.requestId;
    }
    if (value.payload.deviceId === 'fan_01' || value.payload.deviceId === 'light_01' || value.payload.deviceId === 'ac_01') {
      ack.deviceId = value.payload.deviceId;
    }
    if (value.payload.power === 'on' || value.payload.power === 'off') {
      ack.power = value.payload.power;
    }
    const setpoint = Number(value.payload.setpoint);
    if (Number.isFinite(setpoint)) {
      ack.setpoint = setpoint;
    }
    if (typeof value.payload.reason === 'string') {
      ack.reason = value.payload.reason;
    }
    if (typeof value.payload.receivedAt === 'string') {
      ack.receivedAt = value.payload.receivedAt;
    }

    return {
      type: 'command_ack',
      payload: ack
    };
  }

  if (value.type === 'bridge_error' && typeof value.message === 'string') {
    return {
      type: 'bridge_error',
      message: value.message
    };
  }

  return null;
}

export function readTwinBridgeConfig(): TwinBridgeConfig {
  return {
    wsUrl: import.meta.env.VITE_TWIN_BRIDGE_WS_URL ?? 'ws://127.0.0.1:8081'
  };
}

export function createTwinBridgeClient(config: TwinBridgeConfig, handlers: TwinBridgeHandlers): TwinBridgeClient {
  handlers.onConnectionChange('connecting');

  let socket: WebSocket | null = null;
  let connected = false;
  let isClosedByUser = false;
  let reconnectTimer: number | null = null;

  const clearReconnectTimer = () => {
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };

  const connect = () => {
    handlers.onConnectionChange('connecting');
    socket = new WebSocket(config.wsUrl);

    socket.onopen = () => {
      connected = true;
      handlers.onConnectionChange('connected');
    };

    socket.onclose = () => {
      connected = false;
      handlers.onConnectionChange('disconnected');

      if (!isClosedByUser) {
        reconnectTimer = window.setTimeout(connect, 2000);
      }
    };

    socket.onerror = () => {
      handlers.onError('WebSocket bridge error');
    };

    socket.onmessage = (event) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(event.data as string);
      } catch {
        handlers.onError('Received invalid JSON from bridge');
        return;
      }

      const message = parseBridgeMessage(parsed);
      if (!message) {
        handlers.onError('Received invalid bridge payload');
        return;
      }

      if (message.type === 'mqtt_status') {
        handlers.onConnectionChange(message.status);
        return;
      }
      if (message.type === 'sensor_reading') {
        handlers.onSensorReading(message.payload);
        return;
      }
      if (message.type === 'command_ack') {
        handlers.onCommandAck(message.payload);
        return;
      }
      handlers.onError(message.message);
    };
  };

  connect();

  return {
    isConnected: () => connected,
    close: () => {
      isClosedByUser = true;
      clearReconnectTimer();
      if (socket) {
        socket.close();
      }
      socket = null;
      connected = false;
    },
    publishCommand: (command, onError) => {
      if (!socket || socket.readyState !== WebSocket.OPEN) {
        onError('Bridge websocket is not connected. Command not sent.');
        return;
      }

      try {
        socket.send(
          JSON.stringify({
            type: 'publish_command',
            payload: command
          })
        );
      } catch (error) {
        onError(`Failed to send command to bridge: ${(error as Error).message}`);
      }
    }
  };
}

function makeRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

export function createDeviceCommand(args: {
  deviceId: DeviceId;
  power: DevicePower;
  setpoint?: number;
}): DeviceCommand {
  const command: DeviceCommand = {
    requestId: makeRequestId(),
    deviceId: args.deviceId,
    power: args.power,
    source: 'frontend',
    sentAt: new Date().toISOString()
  };

  if (args.deviceId === 'ac_01' && typeof args.setpoint === 'number') {
    command.setpoint = Math.min(27, Math.max(16, Math.round(args.setpoint)));
  }

  return command;
}

export function publishDeviceCommand(
  client: TwinBridgeClient,
  command: DeviceCommand,
  onError: (message: string) => void
): void {
  client.publishCommand(command, onError);
}
