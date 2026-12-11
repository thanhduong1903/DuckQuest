import React, { useEffect, useMemo } from 'react';

export type ConfettiVariant = 'word' | 'module';

interface ScreenConfettiOverlayProps {
  burstKey: number;
  variant: ConfettiVariant;
  onComplete: (burstKey: number) => void;
}

interface ConfettiParticle {
  id: number;
  leftPct: number;
  widthPx: number;
  heightPx: number;
  color: string;
  shape: 'ribbon' | 'square' | 'circle';
  swayX: string;
  driftX: string;
  spin: string;
  delayMs: number;
  durationMs: number;
}

const PALETTE = [
  '#FFCA58', // Cartoon Gold
  '#52E09A', // Emerald Mint
  '#CFC8F3', // Lobby Lavender
  '#FF6B7D', // Coral Rose
  '#85D7FF', // Sky Blue
  '#45D68E', // Bright Jade
  '#FFFFFF', // Crisp White
];

function pseudoRand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export const ScreenConfettiOverlay: React.FC<ScreenConfettiOverlayProps> = ({
  burstKey,
  variant,
  onComplete,
}) => {
  const count = variant === 'module' ? 90 : 52;
  const maxDurationMs = variant === 'module' ? 3600 : 2800;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete(burstKey);
    }, maxDurationMs);
    return () => window.clearTimeout(timer);
  }, [burstKey, maxDurationMs, onComplete]);

  const particles = useMemo<ConfettiParticle[]>(() => {
    return Array.from({ length: count }, (_, idx) => {
      const s = burstKey * 131 + idx * 17;
      const r1 = pseudoRand(s + 1);
      const r2 = pseudoRand(s + 2);
      const r3 = pseudoRand(s + 3);
      const r4 = pseudoRand(s + 4);
      const r5 = pseudoRand(s + 5);

      const shapes: ConfettiParticle['shape'][] = ['ribbon', 'square', 'circle'];
      const shape = shapes[idx % shapes.length];
      const baseSize = shape === 'ribbon' ? 8 + Math.round(r1 * 5) : 9 + Math.round(r1 * 6);

      const swaySign = idx % 2 === 0 ? 1 : -1;
      const swayMag = Math.round(24 + r2 * 65);
      const driftMag = Math.round(-45 + r3 * 90);
      const spinDeg = (idx % 2 === 0 ? 1 : -1) * Math.round(360 + r4 * 540);

      const delaySpan = variant === 'module' ? 900 : 480;
      const minDur = variant === 'module' ? 2000 : 1700;
      const durSpan = variant === 'module' ? 950 : 750;

      return {
        id: idx,
        leftPct: Number((2 + r5 * 96).toFixed(2)),
        widthPx: baseSize,
        heightPx: shape === 'ribbon' ? Math.round(baseSize * 1.9) : baseSize,
        color: PALETTE[idx % PALETTE.length],
        shape,
        swayX: `${swaySign * swayMag}px`,
        driftX: `${driftMag}px`,
        spin: `${spinDeg}deg`,
        delayMs: Math.round(r2 * delaySpan),
        durationMs: Math.round(minDur + r3 * durSpan),
      };
    });
  }, [burstKey, count, variant]);

  return (
    <div
      aria-hidden="true"
      data-testid="screen-confetti-overlay"
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
    >
      {particles.map((p) => (
        <span
          key={`${burstKey}_${p.id}`}
          className={`animate-screen-confetti absolute -top-6 border border-[#181424]/45 shadow-xs ${
            p.shape === 'circle' ? 'rounded-full' : p.shape === 'ribbon' ? 'rounded-sm' : 'rounded-[3px]'
          }`}
          style={
            {
              left: `${p.leftPct}%`,
              width: `${p.widthPx}px`,
              height: `${p.heightPx}px`,
              backgroundColor: p.color,
              '--sway-x': p.swayX,
              '--drift-x': p.driftX,
              '--spin': p.spin,
              '--fall-delay': `${p.delayMs}ms`,
              '--fall-duration': `${p.durationMs}ms`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
