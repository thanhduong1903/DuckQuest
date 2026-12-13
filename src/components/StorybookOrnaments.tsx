import React from 'react';
import { audioEngine } from '../utils/audioEngine';

/**
 * Playful 2D cartoon sparkle stars anchored to the outer corners of the Royal Indigo board.
 */
export const JournalCornerVines: React.FC = () => (
  <>
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      className="pointer-events-none absolute -top-2.5 -left-1.5 sm:-top-3 sm:-left-3 w-7 h-7 sm:w-10 sm:h-10 z-20 animate-gentle-float"
    >
      <path
        d="M24 4 L29 19 L44 24 L29 29 L24 44 L19 29 L4 24 L19 19 Z"
        fill="#FFCA58"
        stroke="#181424"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>

    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      className="pointer-events-none absolute -top-2.5 -right-1.5 sm:-top-3 sm:-right-3 w-7 h-7 sm:w-10 sm:h-10 z-20 animate-gentle-float"
    >
      <path
        d="M24 4 L29 19 L44 24 L29 29 L24 44 L19 29 L4 24 L19 19 Z"
        fill="#52E09A"
        stroke="#181424"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  </>
);

/**
 * Centered bold Cartoon Game section header flanked by comic sparkle flourishes.
 * variant="board" renders crisp white + cartoon ink outline on Royal Indigo boards.
 * variant="card" renders dark ink on cream/white cards (and light text in dark mode).
 */
export const StorybookDividerTitle: React.FC<{
  title: string;
  className?: string;
  variant?: 'board' | 'card';
}> = ({ title, className = '', variant = 'board' }) => {
  const isBoard = variant === 'board';

  return (
    <div className={`flex items-center justify-center gap-1.5 sm:gap-2.5 min-w-0 max-w-full select-none ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 48 20" className="w-4 sm:w-8 h-3.5 sm:h-4 shrink-0">
        <line
          x1="4"
          y1="10"
          x2="30"
          y2="10"
          stroke={isBoard ? '#7D76B8' : '#181424'}
          strokeWidth="3"
          strokeLinecap="round"
          className={isBoard ? '' : 'dark:stroke-[#5E6294]'}
        />
        <path
          d="M38 2 L40.5 7.5 L46 10 L40.5 12.5 L38 18 L35.5 12.5 L30 10 L35.5 7.5 Z"
          fill="#FFCA58"
          stroke="#181424"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>

      <h2
        className={`font-cartoon text-xs sm:text-base md:text-lg font-bold tracking-wide uppercase text-center leading-snug break-words min-w-0 ${
          isBoard
            ? 'text-white text-cartoon-crisp'
            : 'text-[#181424] dark:text-[#F2EFFA]'
        }`}
      >
        {title}
      </h2>

      <svg aria-hidden="true" viewBox="0 0 48 20" className="w-4 sm:w-8 h-3.5 sm:h-4 shrink-0 -scale-x-100">
        <line
          x1="4"
          y1="10"
          x2="30"
          y2="10"
          stroke={isBoard ? '#7D76B8' : '#181424'}
          strokeWidth="3"
          strokeLinecap="round"
          className={isBoard ? '' : 'dark:stroke-[#5E6294]'}
        />
        <path
          d="M38 2 L40.5 7.5 L46 10 L40.5 12.5 L38 18 L35.5 12.5 L30 10 L35.5 7.5 Z"
          fill="#52E09A"
          stroke="#181424"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

/**
 * Bold-inked 4-point cartoon gold sparkle star.
 */
export const SparkleStarIcon: React.FC<{ active?: boolean; className?: string }> = ({
  active = false,
  className = 'w-4 h-4',
}) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
    <path
      d="M12 2 L14.8 9.2 L22 12 L14.8 14.8 L12 22 L9.2 14.8 L2 12 L9.2 9.2 Z"
      fill={active ? '#FFCA58' : '#EAE5F5'}
      stroke="#181424"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Bold-inked 2D Cartoon Star Medal Badge for career rank and topic mastery.
 */
export const WaxSealBadge: React.FC<{
  label: string;
  sublabel?: string;
  tone?: 'gold' | 'crimson' | 'sage';
  className?: string;
}> = ({ label, sublabel, tone = 'crimson', className = '' }) => {
  const colors =
    tone === 'gold'
      ? { outer: '#FFCA58', inner: '#F2A922' }
      : tone === 'sage'
      ? { outer: '#52E09A', inner: '#27B872' }
      : { outer: '#FF758F', inner: '#E04D6B' };

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className="relative w-12 h-12 shrink-0">
        <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_3px_0_#181424]">
          <path
            d="M32 3 L38 7 L45 5 L49 11 L56 12 L57 19 L61 25 L58 32 L61 39 L57 45 L56 52 L49 53 L45 59 L38 57 L32 61 L26 57 L19 59 L15 53 L8 52 L7 45 L3 39 L6 32 L3 25 L7 19 L8 12 L15 11 L19 5 L26 7 Z"
            fill={colors.outer}
            stroke="#181424"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle
            cx="32"
            cy="32"
            r="19"
            fill={colors.inner}
            stroke="#181424"
            strokeWidth="2.2"
          />
          <path
            d="M32 18 L35 27 L44 27 L37 33 L40 42 L32 36 L24 42 L27 33 L20 27 L29 27 Z"
            fill="#FFFFFF"
            stroke="#181424"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="min-w-0 text-left">
        <div className="font-cartoon text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA] leading-tight">
          {label}
        </div>
        {sublabel && (
          <div className="text-[11px] font-semibold text-[#554F73] dark:text-[#ACA6CF] leading-tight mt-0.5">
            {sublabel}
          </div>
        )}
      </div>
    </div>
  );
};

export interface JournalTabItem {
  id: string;
  label: string;
  colorClass: string;
  active?: boolean;
  onClick: () => void;
}

/**
 * Chunky cartoon top folder tabs attached cleanly along the top edge of the Royal Indigo board.
 */
export const JournalFileTabs: React.FC<{ tabs: JournalTabItem[] }> = ({ tabs }) => (
  <div className="flex items-end gap-1 sm:gap-2 px-2 sm:px-7 overflow-x-auto no-scrollbar snap-x">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        type="button"
        onClick={() => {
          audioEngine.playTap();
          tab.onClick();
        }}
        className={`relative snap-start px-3 sm:px-5 py-1.5 sm:py-2 min-h-[38px] sm:min-h-[42px] rounded-t-xl sm:rounded-t-2xl border-[2.5px] sm:border-[3px] border-b-0 border-[#181424] dark:border-[#4E517A] font-cartoon text-[11px] sm:text-sm font-bold tracking-wide whitespace-nowrap shrink-0 cursor-pointer transition-transform duration-150 ${
          tab.active
            ? `${tab.colorClass} translate-y-[2.5px] sm:translate-y-[3px] z-20 pb-2 sm:pb-2.5`
            : 'bg-[#F6F1E5] hover:bg-white text-[#181424] dark:bg-[#292B48] dark:hover:bg-[#323557] dark:text-[#D6D0F0] z-10 opacity-90 hover:opacity-100'
        }`}
      >
        {tab.label}
      </button>
    ))}
  </div>
);
