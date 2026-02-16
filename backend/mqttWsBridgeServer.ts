import mqtt from 'mqtt';
import { WebSocketServer, WebSocket } from 'ws';
import { existsSync, readFileSync } from 'node:fs';
import {
  parseCommandAck,
  parsePublishCommandMessage,
  parseSensorReading,
  type DeviceCommandAck,
  type SensorReading
} from './bridgeProtocol.js';

type BridgeConnectionStatus = 'connecting' | 'connected' | 'disconnected';

interface BridgeConfig {
  mqttHost: string;
  mqttPort: number;
  mqttUsername?: string;
  mqttPassword?: string;
  sensorTopic: string;
  commandTopic: string;
  commandAckTopic: string;
  wsPort: number;
}

type ServerMessage =
  | { type: 'mqtt_status'; status: BridgeConnectionStatus }
  | { type: 'sensor_reading'; payload: SensorReading }
  | { type: 'command_ack'; payload: DeviceCommandAck }
  | { type: 'bridge_error'; message: string };

function loadEnvFromFile(filePath: string): void {
  if (!existsSync(filePath)) {
    return;
  }

  const raw = readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const separator = trimmed.indexOf('=');
    if (separator <= 0) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/^['"]|['"]$/g, '');
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function parsePort(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }
  return fallback;
}

function readConfig(): BridgeConfig {
  return {
    mqttHost: process.env.MQTT_HOST ?? '127.0.0.1',
    mqttPort: parsePort(process.env.MQTT_PORT, 1883),
    mqttUsername: process.env.MQTT_USERNAME,
    mqttPassword: process.env.MQTT_PASSWORD,
    sensorTopic: process.env.MQTT_SENSOR_TOPIC ?? 'home/pi/sensors/all',
    commandTopic: process.env.MQTT_COMMAND_TOPIC ?? 'home/pi/commands/device',
    commandAckTopic: process.env.MQTT_ACK_TOPIC ?? 'home/pi/commands/device/ack',
    wsPort: parsePort(process.env.BRIDGE_WS_PORT, 8081)
  };
}

function asText(raw: Buffer | ArrayBuffer | Buffer[]): string {
  if (Array.isArray(raw)) {
    return Buffer.concat(raw).toString('utf8');
  }
  if (raw instanceof ArrayBuffer) {
    return Buffer.from(raw).toString('utf8');
  }
  return raw.toString('utf8');
}

loadEnvFromFile(process.env.BRIDGE_ENV_FILE ?? '.env');

const config = readConfig();
const mqttUrl = `mqtt://${config.mqttHost}:${config.mqttPort}`;

const wsServer = new WebSocketServer({ port: config.wsPort });
const mqttClient = mqtt.connect(mqttUrl, {
  reconnectPeriod: 2000,
  connectTimeout: 10000,
  clean: true,
  username: config.mqttUsername,
  password: config.mqttPassword
});

let mqttStatus: BridgeConnectionStatus = 'connecting';

wsServer.on('error', (error: Error) => {
  console.error(`WebSocket server error: ${error.message}`);
  process.exit(1);
});

function send(socket: WebSocket, message: ServerMessage): void {
  if (socket.readyState !== WebSocket.OPEN) {
    return;
  }
  socket.send(JSON.stringify(message));
}

function broadcast(message: ServerMessage): void {
  const serialized = JSON.stringify(message);
  for (const client of wsServer.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(serialized);
    }
  }
}

function setMqttStatus(status: BridgeConnectionStatus): void {
  if (mqttStatus === status) {
    return;
  }
  mqttStatus = status;
  broadcast({ type: 'mqtt_status', status });
}

function handleMqttMessage(topic: string, payload: Buffer): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(payload.toString('utf8'));
  } catch {
    broadcast({ type: 'bridge_error', message: `Invalid JSON from MQTT topic: ${topic}` });
    return;
  }

  if (topic === config.sensorTopic) {
    const reading = parseSensorReading(parsed);
    if (reading) {
      broadcast({ type: 'sensor_reading', payload: reading });
    }
    return;
  }

  if (topic === config.commandAckTopic) {
    const ack = parseCommandAck(parsed);
    if (ack) {
      broadcast({ type: 'command_ack', payload: ack });
    }
  }
}

function handleClientMessage(socket: WebSocket, raw: Buffer | ArrayBuffer | Buffer[]): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(asText(raw));
  } catch {
    send(socket, { type: 'bridge_error', message: 'Invalid JSON received from frontend client' });
    return;
  }

  const command = parsePublishCommandMessage(parsed);
  if (!command) {
    send(socket, { type: 'bridge_error', message: 'Invalid publish_command payload' });
    return;
  }

  mqttClient.publish(config.commandTopic, JSON.stringify(command), { qos: 1, retain: false }, (error?: Error) => {
    if (error) {
      send(socket, { type: 'bridge_error', message: `Failed to publish command: ${error.message}` });
    }
  });
}

wsServer.on('connection', (socket) => {
  send(socket, { type: 'mqtt_status', status: mqttStatus });
  socket.on('message', (data, isBinary) => {
    if (isBinary) {
      send(socket, { type: 'bridge_error', message: 'Binary websocket messages are not supported' });
      return;
    }
    handleClientMessage(socket, data);
  });
});

mqttClient.on('connect', () => {
  setMqttStatus('connected');
  mqttClient.subscribe(config.sensorTopic, { qos: 1 }, (error?: Error | null) => {
    if (error) {
      broadcast({ type: 'bridge_error', message: `Failed to subscribe sensor topic: ${error.message}` });
    }
  });
  mqttClient.subscribe(config.commandAckTopic, { qos: 1 }, (error?: Error | null) => {
    if (error) {
      broadcast({ type: 'bridge_error', message: `Failed to subscribe ACK topic: ${error.message}` });
    }
  });
});

mqttClient.on('reconnect', () => setMqttStatus('connecting'));
mqttClient.on('offline', () => setMqttStatus('disconnected'));
mqttClient.on('close', () => setMqttStatus('disconnected'));
mqttClient.on('error', (error: Error) => {
  broadcast({ type: 'bridge_error', message: `MQTT error: ${error.message}` });
});
mqttClient.on('message', (topic: string, payload: Buffer) => {
  handleMqttMessage(topic, payload);
});

function shutdown(): void {
  wsServer.close();
  mqttClient.end(true, () => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

console.log(`Bridge listening on ws://0.0.0.0:${config.wsPort}`);
console.log(`MQTT target: ${mqttUrl}`);
console.log(`Sensor topic: ${config.sensorTopic}`);
console.log(`Command topic: ${config.commandTopic}`);
console.log(`ACK topic: ${config.commandAckTopic}`);
