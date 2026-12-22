export const AnimatedBackground = () => (
  <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-cinema-bg">
    {/* Animated aurora orbs */}
    <div className="absolute -top-40 -left-32 h-[520px] w-[520px] rounded-full bg-purple-700/25 blur-[130px] animate-float-slow" />
    <div
      className="absolute top-[28%] -right-40 h-[560px] w-[560px] rounded-full bg-pink-600/20 blur-[140px] animate-float-slow"
      style={{ animationDelay: '2s' }}
    />
    <div
      className="absolute bottom-[-120px] left-[22%] h-[480px] w-[480px] rounded-full bg-blue-600/20 blur-[140px] animate-float-slow"
      style={{ animationDelay: '4s' }}
    />
    <div
      className="absolute top-[65%] right-[25%] h-[340px] w-[340px] rounded-full bg-orange-500/15 blur-[120px] animate-pulse-glow"
    />

    {/* Subtle cinematic grid overlay */}
    <div
      className="absolute inset-0 opacity-[0.04]"
      style={{
        backgroundImage:
          'linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)',
        backgroundSize: '64px 64px',
      }}
    />
  </div>
);
