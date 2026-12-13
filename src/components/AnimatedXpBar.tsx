import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface AnimatedXpBarProps {
  percent: number;
  celebrateActive?: boolean;
  celebrateKey?: string | number;
  fillTone?: 'emerald' | 'gold' | 'celebration';
  trackClassName?: string;
  heightClassName?: string;
  ariaLabel?: string;
  ariaValueNow?: number;
  ariaValueMax?: number;
}

export const AnimatedXpBar: React.FC<AnimatedXpBarProps> = ({
  percent,
  celebrateActive = false,
  celebrateKey,
  fillTone = 'emerald',
  trackClassName = 'bg-[#E5DEC9] dark:bg-[#161526] border border-[#181424]/25 dark:border-[#4E517A]',
  heightClassName = 'h-3',
  ariaLabel,
  ariaValueNow,
  ariaValueMax,
}) => {
  const safePercent = Math.max(0, Math.min(100, percent));
  const targetRatio = safePercent / 100;
  const prevPercentRef = useRef<number>(safePercent);
  const prevCelebrateKeyRef = useRef<string | number | undefined>(celebrateKey);
  const [sheenCounter, setSheenCounter] = useState<number>(() =>
    celebrateActive || safePercent > 0 ? 1 : 0
  );

  useEffect(() => {
    const pctIncreased = safePercent > prevPercentRef.current;
    const keyChanged =
      celebrateKey !== undefined && celebrateKey !== prevCelebrateKeyRef.current;
    if (pctIncreased || (celebrateActive && keyChanged)) {
      setSheenCounter((c) => c + 1);
    }
    prevPercentRef.current = safePercent;
    prevCelebrateKeyRef.current = celebrateKey;
  }, [safePercent, celebrateActive, celebrateKey]);

  const fillClass =
    fillTone === 'gold'
      ? 'bg-gradient-to-r from-[#FFCA58] via-[#FFE380] to-[#F59E0B]'
      : fillTone === 'celebration'
      ? 'bg-gradient-to-r from-[#45D68E] via-[#52E09A] to-[#FFCA58]'
      : 'bg-[#45D68E] dark:bg-[#52E09A]';

  return (
    <div
      role={ariaLabel ? 'progressbar' : undefined}
      aria-label={ariaLabel}
      aria-valuenow={ariaValueNow}
      aria-valuemin={ariaLabel ? 0 : undefined}
      aria-valuemax={ariaValueMax}
      className={`relative w-full ${heightClassName} rounded-full overflow-hidden ${trackClassName}`}
    >
      <motion.div
        initial={{ scaleX: safePercent > 0 ? Math.max(0.06, targetRatio * 0.45) : 0 }}
        animate={{ scaleX: targetRatio }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: 'left center' }}
        className={`h-full w-full rounded-full ${fillClass}`}
      />

      {sheenCounter > 0 && safePercent > 0 && (
        <span
          key={sheenCounter}
          aria-hidden="true"
          className="animate-xp-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent"
        />
      )}
    </div>
  );
};

interface AnimatedNumberProps {
  value: number;
  durationMs?: number;
  localeFormat?: boolean;
  className?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  durationMs = 520,
  localeFormat = false,
  className,
}) => {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const prevValueRef = useRef<number>(value);

  useEffect(() => {
    const startVal = prevValueRef.current;
    const endVal = value;
    prevValueRef.current = value;

    if (startVal === endVal) {
      setDisplayValue(endVal);
      return;
    }

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplayValue(endVal);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / Math.max(120, durationMs));
      const eased = 1 - Math.pow(1 - t, 3);
      const curr = Math.round(startVal + (endVal - startVal) * eased);
      setDisplayValue(curr);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(endVal);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  const text = localeFormat
    ? displayValue.toLocaleString('vi-VN')
    : String(displayValue);

  return <span className={className}>{text}</span>;
};
