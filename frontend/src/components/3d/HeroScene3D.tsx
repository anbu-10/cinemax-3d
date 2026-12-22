import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, MeshDistortMaterial, Sparkles, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import { usePrefersReducedMotion } from '../../hooks/useMotionAndTimer';

function CinemaAperture() {
  const ring1 = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const core = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (ring1.current) {
      ring1.current.rotation.z += delta * 0.25;
      ring1.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.35) * 0.22;
    }
    if (ring2.current) {
      ring2.current.rotation.z -= delta * 0.18;
      ring2.current.rotation.y += delta * 0.14;
    }
    if (core.current) {
      core.current.rotation.y += delta * 0.2;
      core.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.4) * 0.15;
    }
  });

  return (
    <group position={[2.6, 0.2, -1]}>
      {/* Central luminous lens sphere */}
      <Float speed={2.2} rotationIntensity={0.4} floatIntensity={0.8}>
        <mesh ref={core}>
          <icosahedronGeometry args={[1.25, 2]} />
          <MeshDistortMaterial
            color="#a855f7"
            emissive="#7c3aed"
            emissiveIntensity={0.7}
            roughness={0.18}
            metalness={0.85}
            distort={0.28}
            speed={2}
          />
        </mesh>
      </Float>

      {/* Orbiting Neon Rings */}
      <mesh ref={ring1} rotation={[0.6, 0.4, 0]}>
        <torusGeometry args={[2.15, 0.045, 20, 96]} />
        <meshStandardMaterial color="#ec4899" emissive="#ec4899" emissiveIntensity={1.6} roughness={0.2} />
      </mesh>

      <mesh ref={ring2} rotation={[-0.5, 0.2, 0.4]}>
        <torusGeometry args={[2.75, 0.032, 20, 96]} />
        <meshStandardMaterial color="#38bdf8" emissive="#3b82f6" emissiveIntensity={1.4} roughness={0.2} />
      </mesh>

      {/* Floating cinema film prism shards */}
      <Float speed={1.8} floatIntensity={1.1} rotationIntensity={0.8}>
        <mesh position={[-2.2, 1.4, 0.6]} rotation={[0.3, 0.6, 0.2]}>
          <octahedronGeometry args={[0.36]} />
          <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={1.2} metalness={0.8} roughness={0.1} />
        </mesh>
      </Float>

      <Float speed={2.4} floatIntensity={0.9} rotationIntensity={1.0}>
        <mesh position={[1.9, -1.6, 0.9]} rotation={[0.7, 0.1, 0.4]}>
          <boxGeometry args={[0.42, 0.62, 0.08]} />
          <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={0.9} metalness={0.9} roughness={0.15} />
        </mesh>
      </Float>
    </group>
  );
}

function AmbientParticles() {
  const count = 24;
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        pos: [
          (Math.sin(i * 1.9) * 7.5),
          (Math.cos(i * 2.3) * 3.8),
          -3 - (i % 4),
        ] as [number, number, number],
        scale: 0.08 + (i % 3) * 0.05,
        color: ['#a855f7', '#ec4899', '#3b82f6', '#f97316'][i % 4],
      })),
    []
  );

  return (
    <group>
      {items.map((item, idx) => (
        <Float key={idx} speed={1.2 + (idx % 4) * 0.3} floatIntensity={0.6}>
          <mesh position={item.pos}>
            <sphereGeometry args={[item.scale, 12, 12]} />
            <meshBasicMaterial color={item.color} transparent opacity={0.65} />
          </mesh>
        </Float>
      ))}
    </group>
  );
}

export const HeroScene3D = () => {
  const reduced = usePrefersReducedMotion();

  if (reduced) {
    return (
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_40%,rgba(168,85,247,0.35),transparent_55%),radial-gradient(circle_at_25%_70%,rgba(236,72,153,0.22),transparent_50%)]" />
    );
  }

  return (
    <div className="absolute inset-0 pointer-events-none">
      <WebGLErrorBoundary fallback={<div className="w-full h-full bg-gradient-to-br from-purple-950/30 via-transparent to-pink-950/20" />}>
        <Canvas
          camera={{ position: [0, 0, 7.2], fov: 45 }}
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.45} />
          <pointLight position={[6, 4, 5]} intensity={2.6} color="#a855f7" />
          <pointLight position={[-6, -3, 4]} intensity={2.0} color="#ec4899" />
          <pointLight position={[2, -5, 2]} intensity={1.5} color="#38bdf8" />
          <pointLight position={[0, 6, 1]} intensity={1.2} color="#f97316" />

          <Stars radius={36} depth={25} count={1400} factor={2.5} saturation={0.7} fade speed={0.8} />
          <Sparkles count={70} scale={[12, 6, 6]} size={2.2} speed={0.35} color="#e879f9" opacity={0.7} />

          <CinemaAperture />
          <AmbientParticles />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
};
