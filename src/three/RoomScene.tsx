import { Canvas } from '@react-three/fiber';
import { ContactShadows, Html, OrbitControls } from '@react-three/drei';
import type { DeviceId, TwinState } from '../state/twinStore';
import { Fan } from './devices/Fan';
import { LightFixture } from './devices/LightFixture';
import { AcUnit } from './devices/AcUnit';

interface RoomSceneProps {
  state: TwinState;
  onToggleDevice: (deviceId: DeviceId) => void;
  onHoverDevice: (deviceId: DeviceId | null) => void;
}

interface WallProps {
  position: [number, number, number];
  size: [number, number, number];
}

function Wall({ position, size }: WallProps) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#f8fbff" roughness={0.86} />
    </mesh>
  );
}

function SingleRoomShell() {
  return (
    <group>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[16, 10]} />
        <meshStandardMaterial color="#72addf" roughness={0.82} />
      </mesh>

      <gridHelper args={[16, 36, '#8cc1ee', '#8cc1ee']} position={[0, -0.005, 0]} />

      <mesh receiveShadow position={[0, 0, 0]}>
        <boxGeometry args={[8.2, 0.1, 6.2]} />
        <meshStandardMaterial color="#f6f4ef" roughness={0.92} />
      </mesh>

      <mesh receiveShadow position={[0, 0.06, 0]}>
        <boxGeometry args={[7.7, 0.03, 5.7]} />
        <meshStandardMaterial color="#8f6f4d" roughness={0.78} />
      </mesh>

      <Wall position={[0, 1.12, -3.05]} size={[8.2, 2.24, 0.12]} />
      <Wall position={[4.05, 1.12, 0]} size={[0.12, 2.24, 6.2]} />
      <Wall position={[-4.05, 1.12, 0]} size={[0.12, 2.24, 6.2]} />

      <Wall position={[-2.7, 1.12, 3.05]} size={[2.5, 2.24, 0.12]} />
      <Wall position={[2.65, 1.12, 3.05]} size={[2.7, 2.24, 0.12]} />

      <mesh castShadow receiveShadow position={[0.05, 0.41, -1.9]}>
        <boxGeometry args={[2.6, 0.12, 1.05]} />
        <meshStandardMaterial color="#6c4a2d" roughness={0.62} />
      </mesh>
      <mesh castShadow position={[-1.15, 0.2, -2.3]}>
        <boxGeometry args={[0.1, 0.4, 0.1]} />
        <meshStandardMaterial color="#2e2620" roughness={0.5} />
      </mesh>
      <mesh castShadow position={[1.25, 0.2, -2.3]}>
        <boxGeometry args={[0.1, 0.4, 0.1]} />
        <meshStandardMaterial color="#2e2620" roughness={0.5} />
      </mesh>

      <mesh castShadow receiveShadow position={[-2.35, 0.2, 1.25]}>
        <boxGeometry args={[2.3, 0.3, 1]} />
        <meshStandardMaterial color="#d8d7d0" roughness={0.78} />
      </mesh>
      <mesh castShadow receiveShadow position={[-2.85, 0.4, 1.25]}>
        <boxGeometry args={[0.3, 0.4, 1]} />
        <meshStandardMaterial color="#ced0c8" roughness={0.8} />
      </mesh>

      <mesh castShadow receiveShadow position={[2.4, 0.2, 1.6]}>
        <boxGeometry args={[2.5, 0.18, 1.65]} />
        <meshStandardMaterial color="#d6b075" roughness={0.82} />
      </mesh>
      <mesh castShadow position={[2.4, 0.45, 1.6]}>
        <boxGeometry args={[2.5, 0.3, 0.2]} />
        <meshStandardMaterial color="#f2eee7" roughness={0.84} />
      </mesh>

      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.08, 0.95]}>
        <planeGeometry args={[2.1, 1.3]} />
        <meshStandardMaterial color="#a59064" roughness={0.95} />
      </mesh>

      <mesh castShadow position={[3.95, 1.3, -1.35]}>
        <boxGeometry args={[0.02, 1, 1.6]} />
        <meshStandardMaterial color="#9ec7e5" transparent opacity={0.55} roughness={0.2} metalness={0.05} />
      </mesh>
      <mesh castShadow position={[-3.95, 1.3, -1.15]}>
        <boxGeometry args={[0.02, 0.95, 1.2]} />
        <meshStandardMaterial color="#9dc5e4" transparent opacity={0.5} roughness={0.2} />
      </mesh>

      <mesh castShadow position={[2.9, 0.22, -2.45]}>
        <cylinderGeometry args={[0.12, 0.12, 0.44, 16]} />
        <meshStandardMaterial color="#2f703d" roughness={0.78} />
      </mesh>
      <mesh castShadow position={[2.9, 0.52, -2.45]}>
        <sphereGeometry args={[0.24, 20, 20]} />
        <meshStandardMaterial color="#3f9d50" roughness={0.82} />
      </mesh>
    </group>
  );
}

interface SensorBadgeProps {
  value: number;
  position: [number, number, number];
}

function SensorBadge({ value, position }: SensorBadgeProps) {
  return (
    <Html transform distanceFactor={11} position={position}>
      <div className="sensor-badge">
        <span>Room Temp</span>
        <b>{value.toFixed(1)} C</b>
      </div>
    </Html>
  );
}

export function RoomScene({ state, onToggleDevice, onHoverDevice }: RoomSceneProps) {
  return (
    <Canvas shadows camera={{ position: [8.2, 6.6, 6], fov: 33 }}>
      <color attach="background" args={['#7db3e2']} />
      <fog attach="fog" args={['#7db3e2', 12, 24]} />

      <ambientLight intensity={0.56} />
      <directionalLight
        position={[7.8, 9.5, 5.2]}
        intensity={1.15}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <spotLight position={[-4.2, 4.2, 2.2]} angle={0.4} penumbra={0.5} intensity={0.56} color="#ffe2bd" />

      <SingleRoomShell />

      <Fan
        id="fan_01"
        position={[0, 2.08, -0.15]}
        isOn={state.devices.fan_01.power === 'on'}
        isHovered={state.ui.hoveredObjectId === 'fan_01'}
        onToggle={onToggleDevice}
        onHover={onHoverDevice}
      />

      <LightFixture
        id="light_01"
        position={[-1.85, 2.06, -1.05]}
        isOn={state.devices.light_01.power === 'on'}
        intensity={state.devices.light_01.intensity}
        isHovered={state.ui.hoveredObjectId === 'light_01'}
        onToggle={onToggleDevice}
        onHover={onHoverDevice}
      />

      <LightFixture
        id="light_01"
        position={[1.95, 2.06, -1.05]}
        isOn={state.devices.light_01.power === 'on'}
        intensity={state.devices.light_01.intensity}
        isHovered={state.ui.hoveredObjectId === 'light_01'}
        onToggle={onToggleDevice}
        onHover={onHoverDevice}
      />

      <AcUnit
        id="ac_01"
        position={[3.45, 1.45, -2.55]}
        isOn={state.devices.ac_01.power === 'on'}
        setpoint={state.devices.ac_01.setpoint}
        isHovered={state.ui.hoveredObjectId === 'ac_01'}
        onToggle={onToggleDevice}
        onHover={onHoverDevice}
      />

      <SensorBadge value={state.sensors.temperature} position={[-2.5, 2.2, -2.55]} />

      <ContactShadows position={[0, 0.02, 0]} opacity={0.35} blur={2.1} scale={12} far={5} />
      <OrbitControls
        enableDamping
        dampingFactor={0.07}
        maxDistance={13}
        minDistance={7}
        minPolarAngle={0.8}
        maxPolarAngle={1.24}
        target={[0, 0.45, 0]}
      />
    </Canvas>
  );
}
