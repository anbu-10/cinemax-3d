import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import type { ShowSeatItem } from '../../types';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';
import { formatCurrency } from '../../utils/formatters';

interface CinemaHall3DProps {
  seats: ShowSeatItem[];
  selectedCodes: string[];
  onToggleSeat: (seat: ShowSeatItem) => void;
  movieTitle?: string;
  cameraPreset: 'overview' | 'front' | 'top';
}

const SEAT_COLORS = {
  available: '#10b981', // Green
  selected: '#3b82f6',  // Blue
  occupied: '#ef4444',  // Red
};

function CameraRig({ preset }: { preset: 'overview' | 'front' | 'top' }) {
  const { camera } = useThree();
  const target = useMemo(() => {
    if (preset === 'front') return new THREE.Vector3(0, 2.2, 6.2);
    if (preset === 'top') return new THREE.Vector3(0, 14.5, 4.2);
    return new THREE.Vector3(0, 6.8, 13.8);
  }, [preset]);

  useFrame(() => {
    camera.position.lerp(target, 0.06);
  });

  return null;
}

function CurvedScreen({ title }: { title?: string }) {
  const glowRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (glowRef.current) {
      const mat = glowRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.15 + Math.sin(state.clock.elapsedTime * 1.4) * 0.2;
    }
  });

  return (
    <group position={[0, 2.75, -7.2]}>
      {/* Main curved cinema screen */}
      <mesh ref={glowRef} rotation={[0, Math.PI, 0]}>
        <cylinderGeometry args={[14, 14, 4.3, 48, 1, true, -0.45, 0.9]} />
        <meshStandardMaterial
          color="#e0f2fe"
          emissive="#7c3aed"
          emissiveIntensity={1.15}
          side={THREE.DoubleSide}
          roughness={0.25}
          metalness={0.1}
        />
      </mesh>
      {/* Top & bottom screen frames */}
      <mesh position={[0, -2.2, 0.65]}>
        <boxGeometry args={[12.8, 0.14, 0.22]} />
        <meshStandardMaterial color="#38bdf8" emissive="#3b82f6" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0, 2.2, 0.65]}>
        <boxGeometry args={[12.8, 0.14, 0.22]} />
        <meshStandardMaterial color="#ec4899" emissive="#ec4899" emissiveIntensity={1.4} />
      </mesh>
      {/* Screen text */}
      <Text
        position={[0, 0.2, 0.95]}
        fontSize={0.55}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.12}
      >
        {(title || 'CINEMAX 3D IMAX').toUpperCase()}
      </Text>
      <Text
        position={[0, -0.6, 0.95]}
        fontSize={0.26}
        color="#e9d5ff"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.22}
      >
        ALL EYES THIS WAY
      </Text>
      {/* Floor reflection strip */}
      <mesh position={[0, -2.85, 2.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 4]} />
        <meshBasicMaterial color="#7c3aed" transparent opacity={0.16} />
      </mesh>
    </group>
  );
}

interface SeatMeshProps {
  seat: ShowSeatItem;
  position: [number, number, number];
  isSelected: boolean;
  onToggle: (seat: ShowSeatItem) => void;
}

function SeatMesh({ seat, position, isSelected, onToggle }: SeatMeshProps) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);

  const isOccupied = seat.status === 'booked' || (seat.status === 'locked' && !seat.lockedByCurrentUser);
  const isPremium = seat.category === 'Premium';
  const baseColor = isSelected
    ? SEAT_COLORS.selected
    : isOccupied
    ? SEAT_COLORS.occupied
    : SEAT_COLORS.available;

  const targetY = isSelected ? 0.28 : hovered && !isOccupied ? 0.16 : 0;

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, position[1] + targetY, delta * 12);
      const scale = hovered && !isOccupied ? 1.1 : 1;
      groupRef.current.scale.lerp(new THREE.Vector3(scale, scale, scale), delta * 12);
    }
  });

  const width = isPremium ? 0.72 : 0.56;
  const depth = isPremium ? 0.62 : 0.48;

  return (
    <group
      ref={groupRef}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = isOccupied ? 'not-allowed' : 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (!isOccupied) onToggle(seat);
      }}
    >
      {/* Seat Cushion */}
      <RoundedBox args={[width, 0.22, depth]} radius={0.05} smoothness={3} position={[0, 0.12, 0]} castShadow>
        <meshStandardMaterial
          color={baseColor}
          emissive={isSelected ? '#2563eb' : hovered && !isOccupied ? baseColor : isPremium && !isOccupied ? '#78350f' : '#000000'}
          emissiveIntensity={isSelected ? 0.85 : hovered ? 0.5 : isPremium ? 0.22 : 0.08}
          roughness={isPremium ? 0.22 : 0.45}
          metalness={isPremium ? 0.45 : 0.15}
        />
      </RoundedBox>

      {/* Seat Backrest */}
      <RoundedBox
        args={[width, isPremium ? 0.72 : 0.56, 0.14]}
        radius={0.05}
        smoothness={3}
        position={[0, isPremium ? 0.48 : 0.39, depth * 0.42]}
        rotation={[isPremium ? 0.14 : 0.05, 0, 0]}
        castShadow
      >
        <meshStandardMaterial
          color={baseColor}
          emissive={isSelected ? '#3b82f6' : isPremium && !isOccupied ? '#d97706' : baseColor}
          emissiveIntensity={isSelected ? 0.9 : hovered && !isOccupied ? 0.55 : isPremium ? 0.24 : 0.1}
          roughness={isPremium ? 0.2 : 0.4}
          metalness={isPremium ? 0.5 : 0.15}
        />
      </RoundedBox>

      {/* Premium Luxury Golden Armrests & Headrest Halo */}
      {isPremium && (
        <>
          <mesh position={[-width / 2 - 0.04, 0.28, 0.02]}>
            <boxGeometry args={[0.07, 0.14, depth * 0.88]} />
            <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.45} metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[width / 2 + 0.04, 0.28, 0.02]}>
            <boxGeometry args={[0.07, 0.14, depth * 0.88]} />
            <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.45} metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.88, depth * 0.46]}>
            <boxGeometry args={[width * 0.7, 0.05, 0.08]} />
            <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.9} />
          </mesh>
        </>
      )}

      {/* Hover Tooltip */}
      {hovered && (
        <Html position={[0, 1.35, 0]} center distanceFactor={13} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-xl bg-[#0a0818]/95 border border-purple-400/40 px-3 py-1.5 shadow-2xl backdrop-blur-md">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">{seat.seatCode}</span>
              <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">{seat.category}</span>
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5 flex items-center gap-2">
              <span className="font-semibold text-emerald-300">{formatCurrency(seat.price)}</span>
              <span>•</span>
              <span className={isOccupied ? 'text-rose-400' : isSelected ? 'text-blue-400' : 'text-emerald-400'}>
                {isOccupied ? 'Occupied' : isSelected ? 'Selected' : 'Available'}
              </span>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function Auditorium({ seats, selectedCodes, onToggleSeat, movieTitle }: Omit<CinemaHall3DProps, 'cameraPreset'>) {
  const layout = useMemo(() => {
    const byRow = new Map<string, ShowSeatItem[]>();
    seats.forEach((s) => {
      if (!byRow.has(s.row)) byRow.set(s.row, []);
      byRow.get(s.row)!.push(s);
    });

    const positioned: Array<{ seat: ShowSeatItem; pos: [number, number, number] }> = [];
    const rowLabels: Array<{ row: string; category: string; pos: [number, number, number] }> = [];

    const sortedRows = Array.from(byRow.entries()).sort((a, b) => a[1][0].rowIndex - b[1][0].rowIndex);

    sortedRows.forEach(([rowName, rowSeats], rIdx) => {
      rowSeats.sort((a, b) => a.number - b.number);
      const isPremium = rowSeats[0].category === 'Premium';
      const spacing = isPremium ? 0.96 : 0.74;
      const aisleExtra = 0.65;

      // Calculate total row width
      let totalWidth = 0;
      rowSeats.forEach((s, idx) => {
        totalWidth += spacing;
        if (s.aisleAfter && idx < rowSeats.length - 1) totalWidth += aisleExtra;
      });

      let cursorX = -totalWidth / 2 + spacing / 2;
      const z = -2.8 + rIdx * 1.15;
      const y = rIdx * 0.34;

      rowSeats.forEach((seat, idx) => {
        positioned.push({ seat, pos: [cursorX, y, z] });
        cursorX += spacing;
        if (seat.aisleAfter && idx < rowSeats.length - 1) cursorX += aisleExtra;
      });

      rowLabels.push({
        row: rowName,
        category: rowSeats[0].category,
        pos: [-totalWidth / 2 - 0.85, y + 0.32, z],
      });
    });

    return { positioned, rowLabels, rowCount: sortedRows.length };
  }, [seats]);

  const selectedSet = useMemo(() => new Set(selectedCodes), [selectedCodes]);

  return (
    <group>
      <CurvedScreen title={movieTitle} />

      {/* Auditorium Tiered Floor */}
      {Array.from({ length: layout.rowCount }, (_, i) => (
        <mesh key={i} position={[0, i * 0.34 - 0.14, -2.8 + i * 1.15]} receiveShadow>
          <boxGeometry args={[15.5, 0.28, 1.18]} />
          <meshStandardMaterial color={i >= layout.rowCount - 2 ? '#1e1338' : '#100d21'} roughness={0.85} metalness={0.1} />
        </mesh>
      ))}

      {/* Subtle aisle neon guide strips */}
      {[-3.4, 3.4].map((x, idx) => (
        <mesh key={idx} position={[x, layout.rowCount * 0.17 - 0.08, -2.8 + layout.rowCount * 0.55]} rotation={[0.29, 0, 0]}>
          <boxGeometry args={[0.06, 0.04, layout.rowCount * 1.2]} />
          <meshStandardMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={1.1} />
        </mesh>
      ))}

      {/* Row labels */}
      {layout.rowLabels.map((lbl) => (
        <Text
          key={lbl.row}
          position={lbl.pos}
          fontSize={0.34}
          color={lbl.category === 'Premium' ? '#fbbf24' : '#c4b5fd'}
          anchorX="center"
          anchorY="middle"
        >
          {lbl.row}
        </Text>
      ))}

      {/* Interactive 3D Seats */}
      {layout.positioned.map(({ seat, pos }) => (
        <SeatMesh
          key={seat.seatCode}
          seat={seat}
          position={pos}
          isSelected={selectedSet.has(seat.seatCode)}
          onToggle={onToggleSeat}
        />
      ))}
    </group>
  );
}

export const CinemaHall3D = (props: CinemaHall3DProps) => (
  <div className="relative w-full h-[460px] sm:h-[540px] rounded-2xl overflow-hidden border border-purple-500/25 bg-[radial-gradient(circle_at_50%_15%,#1a1138_0%,#06050d_72%)]">
    <WebGLErrorBoundary>
      <Canvas
        shadows
        camera={{ position: [0, 6.8, 13.8], fov: 44 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#06050d']} />
        <fog attach="fog" args={['#06050d', 18, 36]} />

        <ambientLight intensity={0.55} />
        <directionalLight position={[5, 14, 10]} intensity={1.15} color="#f8fafc" castShadow />
        <pointLight position={[0, 4.5, -5.5]} intensity={2.4} color="#a855f7" distance={22} />
        <pointLight position={[-8, 5, 2]} intensity={1.2} color="#3b82f6" distance={18} />
        <pointLight position={[8, 5, 2]} intensity={1.2} color="#ec4899" distance={18} />

        <CameraRig preset={props.cameraPreset} />
        <Auditorium
          seats={props.seats}
          selectedCodes={props.selectedCodes}
          onToggleSeat={props.onToggleSeat}
          movieTitle={props.movieTitle}
        />
        <OrbitControls
          enablePan={false}
          minDistance={5.5}
          maxDistance={21}
          maxPolarAngle={Math.PI / 2.08}
          minPolarAngle={0.22}
          target={[0, 1.2, -0.5]}
        />
      </Canvas>
    </WebGLErrorBoundary>

    <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/55 backdrop-blur-md border border-white/10 px-3 py-1 text-[11px] text-slate-300">
      <span>Drag to orbit</span>
      <span className="text-purple-400">•</span>
      <span>Scroll to zoom</span>
      <span className="text-purple-400">•</span>
      <span>Click any green seat</span>
    </div>
  </div>
);
