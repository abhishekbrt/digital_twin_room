import { useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { Group } from 'three';
import { Shape } from 'three';

interface FanProps {
  id: 'fan_01';
  position: [number, number, number];
  isOn: boolean;
  isHovered: boolean;
  onToggle: (id: 'fan_01') => void;
  onHover: (id: 'fan_01' | null) => void;
}

const BLADE_SHAPE = (() => {
  const shape = new Shape();
  shape.moveTo(-0.06, -0.048);
  shape.lineTo(0.02, -0.072);
  shape.lineTo(0.78, -0.115);
  shape.quadraticCurveTo(0.95, -0.1, 0.99, -0.01);
  shape.quadraticCurveTo(0.96, 0.1, 0.79, 0.11);
  shape.lineTo(0.02, 0.07);
  shape.lineTo(-0.06, 0.044);
  shape.quadraticCurveTo(-0.11, 0.02, -0.11, 0);
  shape.quadraticCurveTo(-0.11, -0.02, -0.06, -0.048);
  return shape;
})();

const BLADE_GEOMETRY_ARGS: [Shape, { depth: number; bevelEnabled: boolean; curveSegments: number }] = [
  BLADE_SHAPE,
  { depth: 0.024, bevelEnabled: false, curveSegments: 10 }
];

export function Fan({ id, position, isOn, isHovered, onToggle, onHover }: FanProps) {
  const bladesRef = useRef<Group>(null);

  useFrame((_, delta) => {
    if (!bladesRef.current) {
      return;
    }
    bladesRef.current.rotation.y += isOn ? delta * 7.2 : delta * 0.55;
  });

  const creamColor = isHovered ? '#e2dca8' : '#d6d3a1';
  const metalColor = '#a9b0ba';

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onHover(id);
  };

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onHover(null);
  };

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onToggle(id);
  };

  const interactionProps = {
    onPointerOver: handlePointerOver,
    onPointerOut: handlePointerOut,
    onClick: handleClick
  };

  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, 0.23, 0]} {...interactionProps}>
        <cylinderGeometry args={[0.16, 0.12, 0.08, 10]} />
        <meshStandardMaterial color="#c7ccd4" roughness={0.35} metalness={0.62} flatShading />
      </mesh>

      <mesh castShadow position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.24, 10]} />
        <meshStandardMaterial color={metalColor} roughness={0.3} metalness={0.7} flatShading />
      </mesh>

      <mesh castShadow receiveShadow position={[0, -0.09, 0]} {...interactionProps}>
        <cylinderGeometry args={[0.17, 0.12, 0.12, 10]} />
        <meshStandardMaterial color={creamColor} roughness={0.42} metalness={0.28} flatShading />
      </mesh>

      <mesh castShadow position={[0, -0.14, 0]}>
        <cylinderGeometry args={[0.082, 0.09, 0.05, 10]} />
        <meshStandardMaterial color="#cdca96" roughness={0.44} metalness={0.22} flatShading />
      </mesh>

      <group ref={bladesRef} position={[0, -0.13, 0]}>
        {[0, 1, 2].map((index) => (
          <group key={index} rotation={[0, (index * Math.PI * 2) / 3, 0]}>
            <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0.02, 0, -0.012]} {...interactionProps}>
              <extrudeGeometry args={BLADE_GEOMETRY_ARGS} />
              <meshStandardMaterial color={creamColor} roughness={0.46} metalness={0.18} flatShading />
            </mesh>
          </group>
        ))}
      </group>

      <mesh castShadow position={[0, -0.13, 0]}>
        <cylinderGeometry args={[0.056, 0.056, 0.038, 10]} />
        <meshStandardMaterial color="#c8c38f" roughness={0.4} metalness={0.24} flatShading />
      </mesh>
    </group>
  );
}
