import type { DeviceId } from '../state/twinStore';

export interface DeviceMapItem {
  id: DeviceId;
  label: string;
  type: 'fan' | 'light' | 'ac';
  description: string;
  position: [number, number, number];
}

export const DEVICE_MAP: DeviceMapItem[] = [
  {
    id: 'fan_01',
    label: 'Ceiling Fan',
    type: 'fan',
    description: 'Main circulation fan above desk zone',
    position: [0, 2.4, 0]
  },
  {
    id: 'light_01',
    label: 'Pendant Light',
    type: 'light',
    description: 'Task light for desk area',
    position: [-1.2, 2.25, -0.8]
  },
  {
    id: 'ac_01',
    label: 'Wall AC Unit',
    type: 'ac',
    description: 'Split AC indoor unit on north wall',
    position: [2.85, 2.1, -1.7]
  }
];
