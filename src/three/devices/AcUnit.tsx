import { Html } from '@react-three/drei';

interface AcUnitProps {
  id: 'ac_01';
  position: [number, number, number];
  isOn: boolean;
  setpoint: number;
  isHovered: boolean;
  onToggle: (id: 'ac_01') => void;
  onHover: (id: 'ac_01' | null) => void;
}

export function AcUnit({ id, position, isOn, setpoint, isHovered, onToggle, onHover }: AcUnitProps) {
  return (
    <group position={position}>
      <mesh
        castShadow
        receiveShadow
        onPointerOver={(event) => {
          event.stopPropagation();
          onHover(id);
        }}
        onPointerOut={(event) => {
          event.stopPropagation();
          onHover(null);
        }}
        onClick={(event) => {
          event.stopPropagation();
          onToggle(id);
        }}
      >
        <boxGeometry args={[0.9, 0.28, 0.26]} />
        <meshStandardMaterial color={isHovered ? '#cfe5f5' : '#d9e4ed'} metalness={0.15} roughness={0.44} />
      </mesh>

      <mesh position={[0, -0.02, 0.14]}>
        <boxGeometry args={[0.75, 0.09, 0.02]} />
        <meshStandardMaterial emissive={isOn ? '#78c8ff' : '#111111'} emissiveIntensity={isOn ? 1.1 : 0.2} color="#4f6375" />
      </mesh>

      <Html position={[0, 0.02, 0.16]} transform distanceFactor={7}>
        <div className="ac-chip">{isOn ? `${setpoint}C` : 'OFF'}</div>
      </Html>
    </group>
  );
}
