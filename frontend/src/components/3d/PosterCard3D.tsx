import { useRef, useState, type ReactNode } from 'react';

interface PosterCard3DProps {
  children: ReactNode;
  className?: string;
  glowColor?: string;
}

/**
 * Interactive CSS 3D perspective tilt card with specular light sheen.
 */
export const PosterCard3D = ({ children, className = '', glowColor = 'rgba(168,85,247,0.35)' }: PosterCard3DProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 16;
    const rotateX = (0.5 - py) * 14;
    setStyle({
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.03, 1.03, 1.03)`,
      boxShadow: `0 22px 45px -12px ${glowColor}`,
    });
    setGlare({ x: px * 100, y: py * 100, opacity: 0.28 });
  };

  const handleLeave = () => {
    setStyle({ transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)' });
    setGlare((g) => ({ ...g, opacity: 0 }));
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={style}
      className={`relative transition-transform duration-200 ease-out will-change-transform rounded-2xl ${className}`}
    >
      {children}
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl transition-opacity duration-200"
        style={{
          opacity: glare.opacity,
          background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.45), transparent 55%)`,
        }}
      />
    </div>
  );
};
