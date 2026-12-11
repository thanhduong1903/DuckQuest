import React from 'react';
import { EquippedCosmetics } from '../types/game';

/**
 * Crisp 2D golden Duck-Coin SVG icon with miniature duck emblem and bold ink outline.
 */
export const DuckCoinIcon: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 36 36"
    aria-hidden="true"
    className={`select-none shrink-0 ${className}`}
  >
    <circle cx="18" cy="18" r="15.5" fill="#F59E0B" stroke="#181424" strokeWidth="2.8" />
    <circle cx="18" cy="18" r="11.8" fill="#FFCA58" stroke="#B45309" strokeWidth="1.6" />
    {/* Glossy highlight */}
    <path
      d="M10 11 Q14 7.5 21 8.5"
      fill="none"
      stroke="#FFF7CC"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    {/* Miniature duck profile silhouette */}
    <path
      d="M14.2 14.5 C14.2 11.8, 16.5 10.6, 18.8 11.2 C20.6 11.7, 21.4 13.4, 21 15.2 L24.2 15.6 C24.6 16.8, 23.4 17.8, 21.2 17.8 C21.8 19.6, 21.4 22.8, 18.4 23.6 C15.2 24.4, 11.8 23.2, 11.4 20.6 C11.1 18.8, 12.6 17.6, 14.6 17.6 C14.2 16.7, 14.2 15.6, 14.2 14.5 Z"
      fill="#FFF7CC"
      stroke="#181424"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="17.8" cy="14" r="1.2" fill="#181424" />
  </svg>
);

/**
 * Confident cartoon office goose peeking over the primary action button,
 * inspired by bold-inked 2D cartoon game lobbies. Supports live equipped Duck Shop cosmetics.
 */
export const HeroGooseMascot: React.FC<{
  className?: string;
  equipped?: EquippedCosmetics;
}> = ({ className = 'w-28 h-28 sm:w-32 sm:h-32', equipped }) => {
  const hatId = equipped?.hatId;
  const neckId = equipped?.neckId;

  return (
    <svg
      viewBox="0 0 180 175"
      aria-hidden="true"
      className={`select-none pointer-events-none drop-shadow-[0_4px_0_rgba(24,20,36,0.4)] ${className}`}
    >
      {/* Head & Neck */}
      <path
        d="M64 116 C62 86, 58 66, 62 46 C66 24, 108 22, 114 46 C119 66, 117 86, 116 116 Z"
        fill="#F7F5F0"
        stroke="#181424"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      {/* Subtle cel shading on neck */}
      <path
        d="M104 48 C112 62, 113 88, 111 112 L116 112 C117 84, 118 62, 112 46 Z"
        fill="#DFDAE6"
      />
      {/* Head tuft (hidden when wearing full hats) */}
      {!hatId && (
        <path
          d="M84 26 C80 14, 90 10, 92 22 C96 14, 104 16, 98 26"
          fill="#F7F5F0"
          stroke="#181424"
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Eyes */}
      <circle cx="72" cy="52" r="10.5" fill="#FFFFFF" stroke="#181424" strokeWidth="3.5" />
      <circle cx="105" cy="52" r="11" fill="#FFFFFF" stroke="#181424" strokeWidth="3.5" />
      {/* Expressive focused eyelids */}
      <path d="M62 47 Q72 42 82 47" fill="#E6E1ED" stroke="#181424" strokeWidth="3" strokeLinecap="round" />
      <path d="M95 49 Q105 44 116 49" fill="#E6E1ED" stroke="#181424" strokeWidth="3" strokeLinecap="round" />
      <circle cx="74" cy="54" r="3.6" fill="#181424" />
      <circle cx="103" cy="54" r="3.6" fill="#181424" />
      <circle cx="75" cy="52.5" r="1.3" fill="#FFFFFF" />
      <circle cx="104" cy="52.5" r="1.3" fill="#FFFFFF" />

      {/* Optional Gold Spectacles (acc_glasses_gold) */}
      {neckId === 'acc_glasses_gold' && (
        <g>
          <circle cx="72" cy="52" r="12.5" fill="#FFE380" fillOpacity="0.22" stroke="#F59E0B" strokeWidth="3.4" />
          <circle cx="105" cy="52" r="12.8" fill="#FFE380" fillOpacity="0.22" stroke="#F59E0B" strokeWidth="3.4" />
          <line x1="84.5" y1="51.5" x2="92.2" y2="51.5" stroke="#F59E0B" strokeWidth="3.4" strokeLinecap="round" />
          <line x1="59.5" y1="49" x2="54" y2="46" stroke="#181424" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="117.8" y1="49" x2="122" y2="46" stroke="#181424" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}

      {/* Orange Duck Beak */}
      <path
        d="M76 66 C76 58, 101 58, 101 68 C102 78, 96 85, 88 85 C80 85, 75 78, 76 66 Z"
        fill="#FF9838"
        stroke="#181424"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      <path d="M81 66 Q88 62 95 66" fill="none" stroke="#181424" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M80 75 Q88 80 97 75" fill="none" stroke="#181424" strokeWidth="2.5" strokeLinecap="round" />

      {/* Neck Accessories */}
      {neckId === 'acc_bowtie_ruby' ? (
        <g>
          <polygon
            points="89,98 70,88 70,108"
            fill="#E11D48"
            stroke="#181424"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <polygon
            points="89,98 108,88 108,108"
            fill="#E11D48"
            stroke="#181424"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <circle cx="89" cy="98" r="6" fill="#FF758F" stroke="#181424" strokeWidth="3" />
        </g>
      ) : neckId === 'acc_scarf_emerald' ? (
        <g>
          <path
            d="M60 92 Q89 105 118 92 L117 109 Q89 121 61 109 Z"
            fill="#10B981"
            stroke="#181424"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path d="M66 99 Q89 109 112 99" fill="none" stroke="#FFE380" strokeWidth="2.6" strokeDasharray="5 4" />
          <path
            d="M96 108 L111 105 L115 132 L100 134 Z"
            fill="#059669"
            stroke="#181424"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <line x1="102" y1="125" x2="112" y2="124" stroke="#FFE380" strokeWidth="2.6" />
        </g>
      ) : (
        /* Default Office Necktie (Blue, or Executive Gold when paired with Gold Spectacles) */
        <g>
          <polygon
            points="89,90 98,99 93,126 89,131 85,126 80,99"
            fill={neckId === 'acc_glasses_gold' ? '#F59E0B' : '#4D94F0'}
            stroke="#181424"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <line
            x1="82"
            y1="107"
            x2="95"
            y2="112"
            stroke={neckId === 'acc_glasses_gold' ? '#FFF7CC' : '#FFFFFF'}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="84"
            y1="118"
            x2="93"
            y2="122"
            stroke={neckId === 'acc_glasses_gold' ? '#FFF7CC' : '#FFFFFF'}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Body Torso */}
      <path
        d="M46 158 C46 120, 62 106, 90 106 C118 106, 134 120, 134 158 Z"
        fill="#F7F5F0"
        stroke="#181424"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />

      {/* Crossed Folded Wings */}
      <path
        d="M44 138 C54 122, 92 122, 108 138 C112 146, 98 156, 68 154 C52 152, 40 146, 44 138 Z"
        fill="#EFECE5"
        stroke="#181424"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M136 138 C126 122, 88 122, 72 138 C68 146, 82 156, 112 154 C128 152, 140 146, 136 138 Z"
        fill="#F7F5F0"
        stroke="#181424"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Hat Accessories (Rendered above head) */}
      {hatId === 'acc_headset_pro' && (
        <g>
          {/* Headband */}
          <path
            d="M55 56 C53 16, 125 16, 123 56"
            fill="none"
            stroke="#181424"
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <path
            d="M55 56 C53 16, 125 16, 123 56"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {/* Ear cups */}
          <rect x="46" y="45" width="13" height="23" rx="6" fill="#4D468E" stroke="#181424" strokeWidth="3.2" />
          <rect x="119" y="45" width="13" height="23" rx="6" fill="#4D468E" stroke="#181424" strokeWidth="3.2" />
          <circle cx="52.5" cy="56.5" r="3" fill="#85D7FF" />
          <circle cx="125.5" cy="56.5" r="3" fill="#85D7FF" />
          {/* Boom mic */}
          <path d="M124 65 Q120 82 99 81" fill="none" stroke="#181424" strokeWidth="3.4" strokeLinecap="round" />
          <ellipse cx="97" cy="81" rx="5.5" ry="3.8" fill="#181424" stroke="#85D7FF" strokeWidth="1.5" />
        </g>
      )}

      {hatId === 'acc_hat_fedora' && (
        <g>
          <path
            d="M44 35 Q88 44 134 33 Q125 26 115 26 L109 8 Q88 3 68 8 L61 26 Q51 27 44 35 Z"
            fill="#9B775B"
            stroke="#181424"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <path d="M62 24 Q88 30 114 24" fill="none" stroke="#4D3627" strokeWidth="5.2" />
        </g>
      )}

      {hatId === 'acc_grad_cap' && (
        <g>
          {/* Cap skull base */}
          <path
            d="M62 34 C65 21, 111 21, 114 34 Z"
            fill="#2E2759"
            stroke="#181424"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Flat mortarboard */}
          <polygon
            points="88,6 136,20 88,33 40,20"
            fill="#3B3273"
            stroke="#181424"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <circle cx="88" cy="19" r="3.4" fill="#FFCA58" stroke="#181424" strokeWidth="2" />
          {/* Gold tassel */}
          <path d="M88 19 L126 24 L128 45" fill="none" stroke="#FFCA58" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="128" cy="47" r="4" fill="#F59E0B" stroke="#181424" strokeWidth="2.2" />
        </g>
      )}

      {hatId === 'acc_crown_exec' && (
        <g>
          <path
            d="M59 35 L55 11 L74 22 L88 6 L102 22 L121 11 L117 35 Z"
            fill="#FFCA58"
            stroke="#181424"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <path d="M59 30 Q88 34 117 30" fill="none" stroke="#B45309" strokeWidth="2.4" />
          <polygon points="88,18 93,24 88,29 83,24" fill="#10B981" stroke="#181424" strokeWidth="1.8" />
          <circle cx="69" cy="25" r="2.6" fill="#E11D48" stroke="#181424" strokeWidth="1.4" />
          <circle cx="107" cy="25" r="2.6" fill="#38BDF8" stroke="#181424" strokeWidth="1.4" />
        </g>
      )}
    </svg>
  );
};

/**
 * Top-right detective office duck duo holding an unfolded map beside the speech bubble.
 */
export const DetectiveDuoMascots: React.FC<{ className?: string }> = ({
  className = 'w-40 h-28 sm:w-48 sm:h-32',
}) => (
  <svg
    viewBox="0 0 240 165"
    aria-hidden="true"
    className={`select-none pointer-events-none drop-shadow-[0_4px_0_rgba(24,20,36,0.28)] ${className}`}
  >
    {/* Left White Duck with Fedora */}
    <g>
      <path d="M56 138 L52 158 M72 138 L74 158" stroke="#E07D26" strokeWidth="5" strokeLinecap="round" />
      <path
        d="M36 140 C36 96, 46 60, 66 56 C86 52, 96 90, 96 140 Z"
        fill="#F7F5F0"
        stroke="#181424"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Eyes */}
      <circle cx="54" cy="64" r="9.5" fill="#FFFFFF" stroke="#181424" strokeWidth="3.2" />
      <circle cx="77" cy="64" r="9.5" fill="#FFFFFF" stroke="#181424" strokeWidth="3.2" />
      <circle cx="56" cy="65" r="3" fill="#181424" />
      <circle cx="75" cy="65" r="3" fill="#181424" />
      {/* Beak */}
      <path
        d="M57 78 C57 71, 78 71, 79 79 C79 86, 72 91, 66 91 C60 91, 56 85, 57 78 Z"
        fill="#FF9838"
        stroke="#181424"
        strokeWidth="3.2"
      />
      {/* Brown Fedora Hat */}
      <path
        d="M32 48 Q66 56 98 46 Q92 40 84 40 L79 22 Q65 18 52 22 L47 40 Q38 41 32 48 Z"
        fill="#9B775B"
        stroke="#181424"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path d="M48 39 Q65 44 83 39" fill="none" stroke="#4D3627" strokeWidth="4.5" />
    </g>

    {/* Right Blue Duck with Deerstalker Cap & Scarf */}
    <g>
      <path d="M150 138 L148 158 M168 138 L170 158" stroke="#E07D26" strokeWidth="5" strokeLinecap="round" />
      <path
        d="M128 140 C128 96, 138 58, 160 56 C182 54, 192 94, 192 140 Z"
        fill="#4D94F0"
        stroke="#181424"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Eyes */}
      <circle cx="148" cy="65" r="9.5" fill="#FFFFFF" stroke="#181424" strokeWidth="3.2" />
      <circle cx="171" cy="65" r="9.5" fill="#FFFFFF" stroke="#181424" strokeWidth="3.2" />
      <circle cx="150" cy="66" r="3" fill="#181424" />
      <circle cx="169" cy="66" r="3" fill="#181424" />
      {/* Beak */}
      <path
        d="M148 79 C148 72, 171 72, 172 80 C172 87, 165 92, 159 92 C153 92, 148 86, 148 79 Z"
        fill="#FF9838"
        stroke="#181424"
        strokeWidth="3.2"
      />
      {/* Knit Detective Cap */}
      <path
        d="M132 49 C136 28, 184 28, 188 49 Z"
        fill="#5F5A78"
        stroke="#181424"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle cx="160" cy="24" r="5" fill="#5F5A78" stroke="#181424" strokeWidth="3" />
      {/* Scarf */}
      <path
        d="M138 96 Q160 105 182 96 L180 108 Q160 116 139 108 Z"
        fill="#6A647A"
        stroke="#181424"
        strokeWidth="3"
      />
    </g>

    {/* Unfolded Shared Office Map held between them */}
    <path
      d="M54 114 L92 104 L126 112 L172 104 L178 134 L132 142 L94 134 L50 142 Z"
      fill="#C9C4D6"
      stroke="#181424"
      strokeWidth="3.6"
      strokeLinejoin="round"
    />
    <path d="M92 104 L94 134 M126 112 L132 142" stroke="#181424" strokeWidth="2.4" />
    <path
      d="M72 124 Q94 116 114 126 T156 120"
      fill="none"
      stroke="#5C5675"
      strokeWidth="2.5"
      strokeDasharray="4 4"
      strokeLinecap="round"
    />
    {/* Tiny wings gripping map */}
    <ellipse cx="52" cy="126" rx="10" ry="7" fill="#F7F5F0" stroke="#181424" strokeWidth="3.2" />
    <ellipse cx="176" cy="120" rx="10" ry="7" fill="#4D94F0" stroke="#181424" strokeWidth="3.2" />
  </svg>
);

/**
 * Glossy purple cartoon pushpin pinned to the active carousel card corner.
 */
export const CartoonPushPin: React.FC<{ className?: string }> = ({
  className = 'w-8 h-8',
}) => (
  <svg viewBox="0 0 40 40" aria-hidden="true" className={`select-none pointer-events-none ${className}`}>
    <line x1="19" y1="21" x2="10" y2="33" stroke="#181424" strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="24" cy="15" r="10.5" fill="#C45CEB" stroke="#181424" strokeWidth="3" />
    <ellipse cx="21" cy="11.5" rx="3.8" ry="2.2" transform="rotate(-28 21 11.5)" fill="#F1B8FF" />
  </svg>
);

/**
 * Chunky white cartoon chevron arrow for carousel & back navigation.
 */
export const CartoonArrowIcon: React.FC<{
  direction: 'left' | 'up' | 'down';
  className?: string;
}> = ({ direction, className = 'w-7 h-7' }) => {
  const rotation =
    direction === 'up' ? 'rotate-90' : direction === 'down' ? '-rotate-90' : '';
  return (
    <svg
      viewBox="0 0 36 36"
      aria-hidden="true"
      className={`${rotation} ${className} drop-shadow-[0_3px_0_#181424]`}
    >
      <path
        d="M23 7 L11 18 L23 29 L27 24 L19 18 L27 12 Z"
        fill="#FFFFFF"
        stroke="#181424"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
    </svg>
  );
};
