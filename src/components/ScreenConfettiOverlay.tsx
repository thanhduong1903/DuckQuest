import React, { useEffect, useMemo, useRef } from 'react';
import { Award } from 'lucide-react';

export type ConfettiVariant = 'word' | 'module' | 'fireworks';

export interface CelebrationBannerInfo {
  titleVi: string;
  subtitleVi?: string;
}

interface ScreenConfettiOverlayProps {
  burstKey: number;
  variant: ConfettiVariant;
  banner?: CelebrationBannerInfo;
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

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  launchAtMs: number;
  launched: boolean;
  exploded: boolean;
  color: string;
  secondaryColor: string;
  trail: { x: number; y: number }[];
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
  twinkleOffset: number;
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

const FIREWORK_PAIRS: [string, string][] = [
  ['#FFCA58', '#FFF3B0'],
  ['#52E09A', '#D1FAE5'],
  ['#FF6B7D', '#FFE4E6'],
  ['#85D7FF', '#E0F2FE'],
  ['#CFC8F3', '#FFCA58'],
];

function pseudoRand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const FireworksCanvasLayer: React.FC<{ burstKey: number; durationMs: number }> = ({
  burstKey,
  durationMs,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const w = window.innerWidth;
    const h = window.innerHeight;

    const launchTimes = [60, 420, 820, 1280, 1750, 2220, 2700];
    const rockets: FireworkRocket[] = launchTimes.map((launchAtMs, idx) => {
      const s = burstKey * 97 + idx * 31;
      const r1 = pseudoRand(s + 1);
      const r2 = pseudoRand(s + 2);
      const xFrac = 0.16 + ((idx % 5) * 0.17) + (r1 - 0.5) * 0.08;
      const startX = Math.max(48, Math.min(w - 48, w * xFrac));
      const targetY = Math.max(90, Math.min(h * 0.44, h * (0.16 + r2 * 0.24)));
      const [color, secondaryColor] = FIREWORK_PAIRS[idx % FIREWORK_PAIRS.length];
      return {
        x: startX,
        y: h + 16,
        vx: (r1 - 0.5) * 2.2,
        vy: -(11.5 + r2 * 3.5),
        targetY,
        launchAtMs,
        launched: false,
        exploded: false,
        color,
        secondaryColor,
        trail: [],
      };
    });

    const sparks: FireworkSpark[] = [];
    const startTs = performance.now();

    const detonate = (rocket: FireworkRocket, idx: number) => {
      const sparkCount = 46;
      for (let i = 0; i < sparkCount; i++) {
        const angle = (Math.PI * 2 * i) / sparkCount + (pseudoRand(burstKey + idx * 50 + i) - 0.5) * 0.14;
        const speed = 2.4 + pseudoRand(burstKey + idx * 70 + i * 3) * 5.2;
        const isInner = i % 3 === 0;
        sparks.push({
          x: rocket.x,
          y: rocket.y,
          vx: Math.cos(angle) * speed * (isInner ? 0.58 : 1),
          vy: Math.sin(angle) * speed * (isInner ? 0.58 : 1),
          alpha: 1,
          decay: 0.011 + pseudoRand(burstKey + i * 9) * 0.008,
          size: isInner ? 2.4 : 3.2,
          color: i % 4 === 0 ? rocket.secondaryColor : rocket.color,
          twinkleOffset: i * 0.7,
        });
      }
    };

    const tick = (now: number) => {
      const elapsed = now - startTs;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      rockets.forEach((r, idx) => {
        if (!r.launched && elapsed >= r.launchAtMs) {
          r.launched = true;
        }
        if (!r.launched || r.exploded) return;

        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 7) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.18;

        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.5 + (t / r.trail.length) * 1.5, 0, Math.PI * 2);
          ctx.fillStyle = r.secondaryColor;
          ctx.globalAlpha = (t + 1) / r.trail.length * 0.55;
          ctx.fill();
        }

        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = r.color;
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -1.2) {
          r.exploded = true;
          detonate(r, idx);
        }
      });

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.975;
        s.vy = s.vy * 0.975 + 0.065;
        s.alpha -= s.decay;

        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        const twinkle = 0.72 + 0.28 * Math.sin(elapsed * 0.02 + s.twinkleOffset);
        ctx.globalAlpha = Math.max(0, s.alpha * twinkle);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();

        ctx.globalAlpha = Math.max(0, s.alpha * 0.35);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 2.1, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (elapsed < durationMs || sparks.length > 0) {
        animId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [burstKey, durationMs]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[71]"
    />
  );
};

export const ScreenConfettiOverlay: React.FC<ScreenConfettiOverlayProps> = ({
  burstKey,
  variant,
  banner,
  onComplete,
}) => {
  const isFireworks = variant === 'fireworks';
  const count = isFireworks ? 115 : variant === 'module' ? 90 : 52;
  const maxDurationMs = isFireworks ? 4700 : variant === 'module' ? 3600 : 2800;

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

      const delaySpan = isFireworks ? 1400 : variant === 'module' ? 900 : 480;
      const minDur = isFireworks ? 2300 : variant === 'module' ? 2000 : 1700;
      const durSpan = isFireworks ? 1100 : variant === 'module' ? 950 : 750;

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
  }, [burstKey, count, isFireworks, variant]);

  return (
    <div
      aria-hidden="true"
      data-testid={isFireworks ? 'screen-fireworks-overlay' : 'screen-confetti-overlay'}
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
    >
      {isFireworks && (
        <FireworksCanvasLayer burstKey={burstKey} durationMs={maxDurationMs - 400} />
      )}

      {isFireworks && banner && (
        <div className="fixed top-4 sm:top-6 left-1/2 -translate-x-1/2 z-[72] w-[calc(100%-24px)] max-w-lg animate-card-pop">
          <div className="rounded-2xl bg-[#332E63] text-white border-[3px] border-[#181424] shadow-[0_6px_0_#181424] px-4 py-3 flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#FFCA58] text-[#181424] border-2 border-[#181424] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="font-cartoon text-sm sm:text-base font-bold text-[#FFCA58] leading-snug truncate">
                {banner.titleVi}
              </div>
              {banner.subtitleVi && (
                <div className="text-xs font-semibold text-[#EBE7F9] leading-snug truncate">
                  {banner.subtitleVi}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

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
