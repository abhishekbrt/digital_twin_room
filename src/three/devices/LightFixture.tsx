interface LightFixtureProps {
  id: 'light_01';
  position: [number, number, number];
  isOn: boolean;
  intensity: number;
  isHovered: boolean;
  onToggle: (id: 'light_01') => void;
  onHover: (id: 'light_01' | null) => void;
}

export function LightFixture({
  id,
  position,
  isOn,
  intensity,
  isHovered,
  onToggle,
  onHover
}: LightFixtureProps) {
  return (
    <group position={position}>
      <mesh
        castShadow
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
        <cylinderGeometry args={[0.25, 0.22, 0.16, 32]} />
        <meshStandardMaterial color={isHovered ? '#f29263' : '#f2e6d3'} roughness={0.3} metalness={0.08} />
      </mesh>

      <mesh position={[0, -0.18, 0]} castShadow>
        <sphereGeometry args={[0.095, 24, 24]} />
        <meshStandardMaterial emissive={isOn ? '#ffdca6' : '#1d1d1d'} emissiveIntensity={isOn ? 1.9 : 0.12} color="#fff7e3" />
      </mesh>

      <pointLight position={[0, -0.19, 0]} intensity={isOn ? 5.4 * intensity : 0} distance={9.5} decay={1.8} color="#ffe5b8" />
      <pointLight position={[0, -0.3, 0]} intensity={isOn ? 2.2 * intensity : 0} distance={7.5} decay={2} color="#ffd899" />
    </group>
  );
}
