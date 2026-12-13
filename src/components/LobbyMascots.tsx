import React from 'react';
import { getOtterCharacter } from '../data/otterCharacters';
import { EquippedCosmetics, OtterCharacterId } from '../types/game';

/**
 * Crisp 2D golden Otter-Coin SVG icon with miniature river otter emblem and bold ink outline.
 * Exported as both DuckCoinIcon (backward-compatible alias) and OtterCoinIcon.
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
    {/* Glossy rim highlight */}
    <path
      d="M10 11 Q14 7.5 21 8.5"
      fill="none"
      stroke="#FFF7CC"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    {/* Miniature river otter ears */}
    <circle cx="12.2" cy="14.2" r="2.3" fill="#8C5E40" stroke="#181424" strokeWidth="1.4" />
    <circle cx="23.8" cy="14.2" r="2.3" fill="#8C5E40" stroke="#181424" strokeWidth="1.4" />
    {/* Miniature otter face */}
    <ellipse cx="18" cy="18.6" rx="6.8" ry="5.8" fill="#FFF7E6" stroke="#181424" strokeWidth="1.6" />
    {/* Warm brown forehead crown */}
    <path
      d="M11.7 17.2 C12.4 13.6, 15.1 12.6, 18 12.6 C20.9 12.6, 23.6 13.6, 24.3 17.2 C22.2 15.8, 19.9 15.5, 18 15.5 C16.1 15.5, 13.8 15.8, 11.7 17.2 Z"
      fill="#A47351"
    />
    {/* Eyes & dark button nose */}
    <circle cx="15.3" cy="17.2" r="1.15" fill="#181424" />
    <circle cx="20.7" cy="17.2" r="1.15" fill="#181424" />
    <ellipse cx="18" cy="19.1" rx="1.9" ry="1.3" fill="#2A1A14" />
    {/* Tiny inverted-Y smile */}
    <path
      d="M18 20.3 L18 21.4 M18 21.4 L16.5 22.3 M18 21.4 L19.5 22.3"
      fill="none"
      stroke="#181424"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
  </svg>
);

export const OtterCoinIcon = DuckCoinIcon;

/**
 * Adorable bold-inked cartoon Office River Otter mascot inspired by warm chestnut & cream
 * watercolor otters. Supports all live equipped Otter Shop cosmetics (hats, glasses, neckwear).
 * Exported as both HeroGooseMascot (backward-compatible alias) and HeroOtterMascot.
 */
export const HeroGooseMascot: React.FC<{
  className?: string;
  equipped?: EquippedCosmetics;
  characterId?: OtterCharacterId | '';
}> = ({ className = 'w-28 h-28 sm:w-32 sm:h-32', equipped, characterId }) => {
  const hatId = equipped?.hatId;
  const neckId = equipped?.neckId;
  const p = getOtterCharacter(characterId).palette;

  return (
    <svg
      viewBox="0 0 180 175"
      aria-hidden="true"
      className={`select-none pointer-events-none drop-shadow-[0_4px_0_rgba(24,20,36,0.4)] ${className}`}
    >
      {/* Cute Otter Ears (tucked on sides of head) */}
      <g>
        <ellipse
          cx="51"
          cy="44"
          rx="8.5"
          ry="7.5"
          transform="rotate(-20 51 44)"
          fill={p.ear}
          stroke="#181424"
          strokeWidth="3.8"
        />
        <ellipse
          cx="51.5"
          cy="44.5"
          rx="4.2"
          ry="3.6"
          transform="rotate(-20 51.5 44.5)"
          fill={p.earInner}
        />
        <ellipse
          cx="129"
          cy="44"
          rx="8.5"
          ry="7.5"
          transform="rotate(20 129 44)"
          fill={p.ear}
          stroke="#181424"
          strokeWidth="3.8"
        />
        <ellipse
          cx="128.5"
          cy="44.5"
          rx="4.2"
          ry="3.6"
          transform="rotate(20 128.5 44.5)"
          fill={p.earInner}
        />
      </g>

      {/* Body Torso (plump standing river otter silhouette) */}
      <path
        d="M44 160 C44 122, 54 98, 64 88 L116 88 C126 98, 136 122, 136 160 Z"
        fill={p.fur}
        stroke="#181424"
        strokeWidth="4.4"
        strokeLinejoin="round"
      />
      {/* Subtle warm cel-shading on right flank */}
      <path
        d="M114 92 C124 104, 131 126, 131 157 L134 157 C134 124, 126 100, 116 90 Z"
        fill={p.furDark}
      />
      {/* Soft cream belly & chest patch */}
      <path
        d="M65 92 C60 116, 61 140, 68 158 L112 158 C119 140, 120 116, 115 92 Z"
        fill={p.belly}
      />
      {/* Delicate chest fur V-tuft */}
      <path
        d="M72 104 Q90 120 108 104"
        fill="none"
        stroke={p.chestTuft}
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Head Silhouette */}
      <path
        d="M50 62 C50 32, 68 23, 90 23 C112 23, 130 32, 130 62 C130 85, 114 97, 90 97 C66 97, 50 85, 50 62 Z"
        fill={p.fur}
        stroke="#181424"
        strokeWidth="4.4"
        strokeLinejoin="round"
      />

      {/* Subtle warm forehead texture */}
      <path
        d="M64 34 Q90 26 116 34"
        fill="none"
        stroke={p.highlight}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Signature Cream Cheeks & Muzzle Mask */}
      <path
        d="M53 63 C53 48, 67 44, 79 47 C84 43, 96 43, 101 47 C113 44, 127 48, 127 63 C127 82, 112 94, 90 94 C68 94, 53 82, 53 63 Z"
        fill={p.muzzle}
      />
      {/* Subtle peach cheek blush */}
      <ellipse cx="64" cy="70" rx="7.5" ry="4.5" fill={p.blush} opacity="0.48" />
      <ellipse cx="116" cy="70" rx="7.5" ry="4.5" fill={p.blush} opacity="0.48" />

      {/* Cute head fur tuft (hidden when wearing full hats) */}
      {!hatId && (
        <path
          d="M84 24 C82 15, 90 14, 91 22 C94 15, 101 17, 97 24"
          fill={p.fur}
          stroke="#181424"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Glossy Round Otter Eyes */}
      <circle cx="72" cy="54" r="6.4" fill="#181424" />
      <circle cx="108" cy="54" r="6.4" fill="#181424" />
      <circle cx="70.2" cy="51.8" r="2.2" fill="#FFFFFF" />
      <circle cx="106.2" cy="51.8" r="2.2" fill="#FFFFFF" />
      <circle cx="74" cy="56" r="1" fill="#FFFFFF" opacity="0.7" />
      <circle cx="110" cy="56" r="1" fill="#FFFFFF" opacity="0.7" />

      {/* Cute Dark Otter Nose + Inverted-Y Smile */}
      <ellipse cx="90" cy="63" rx="9.5" ry="6.2" fill={p.nose} stroke="#181424" strokeWidth="2.4" />
      <ellipse cx="87.5" cy="61" rx="3.2" ry="1.6" fill="#6D4B3B" opacity="0.75" />
      <path
        d="M90 69 L90 76 M90 76 Q83 82 77 78 M90 76 Q97 82 103 78"
        fill="none"
        stroke="#181424"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Delicate Otter Whiskers */}
      <g stroke="#5D4234" strokeWidth="2" strokeLinecap="round" opacity="0.82">
        <path d="M64 66 Q50 64 39 67" />
        <path d="M65 71 Q51 73 41 78" />
        <path d="M67 76 Q55 80 48 86" />
        <path d="M116 66 Q130 64 141 67" />
        <path d="M115 71 Q129 73 139 78" />
        <path d="M113 76 Q125 80 132 86" />
      </g>

      {/* Optional Gold Spectacles (acc_glasses_gold) */}
      {neckId === 'acc_glasses_gold' && (
        <g>
          <circle
            cx="72"
            cy="54"
            r="12"
            fill="#FFE380"
            fillOpacity="0.22"
            stroke="#F59E0B"
            strokeWidth="3.4"
          />
          <circle
            cx="108"
            cy="54"
            r="12"
            fill="#FFE380"
            fillOpacity="0.22"
            stroke="#F59E0B"
            strokeWidth="3.4"
          />
          <line
            x1="84"
            y1="54"
            x2="96"
            y2="54"
            stroke="#F59E0B"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <line
            x1="60"
            y1="52"
            x2="51"
            y2="49"
            stroke="#181424"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <line
            x1="120"
            y1="52"
            x2="129"
            y2="49"
            stroke="#181424"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Neck Accessories */}
      {neckId === 'acc_bowtie_ruby' ? (
        <g>
          <polygon
            points="90,101 70,91 70,111"
            fill="#E11D48"
            stroke="#181424"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <polygon
            points="90,101 110,91 110,111"
            fill="#E11D48"
            stroke="#181424"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <circle cx="90" cy="101" r="6" fill="#FF758F" stroke="#181424" strokeWidth="3" />
        </g>
      ) : neckId === 'acc_scarf_emerald' ? (
        <g>
          <path
            d="M58 92 Q90 107 122 92 L120 110 Q90 123 60 110 Z"
            fill="#10B981"
            stroke="#181424"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path
            d="M65 100 Q90 111 115 100"
            fill="none"
            stroke="#FFE380"
            strokeWidth="2.6"
            strokeDasharray="5 4"
          />
          <path
            d="M98 109 L113 106 L117 134 L102 136 Z"
            fill="#059669"
            stroke="#181424"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <line x1="104" y1="127" x2="114" y2="126" stroke="#FFE380" strokeWidth="2.6" />
        </g>
      ) : (
        /* Default Office Necktie (Blue, or Executive Gold when paired with Gold Spectacles) */
        <g>
          <polygon
            points="90,94 99,103 94,130 90,136 86,130 81,103"
            fill={neckId === 'acc_glasses_gold' ? '#F59E0B' : '#4D94F0'}
            stroke="#181424"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <line
            x1="83"
            y1="111"
            x2="96"
            y2="116"
            stroke={neckId === 'acc_glasses_gold' ? '#FFF7CC' : '#FFFFFF'}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <line
            x1="85"
            y1="122"
            x2="94"
            y2="126"
            stroke={neckId === 'acc_glasses_gold' ? '#FFF7CC' : '#FFFFFF'}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Dark Brown River Otter Paws resting forward */}
      <g>
        <path
          d="M46 130 C56 122, 76 128, 82 142 C85 149, 76 156, 62 154 C50 152, 42 140, 46 130 Z"
          fill="#5C3A27"
          stroke="#181424"
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
        <path
          d="M72 146 L76 151 M65 148 L67 153"
          stroke="#181424"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M134 130 C124 122, 104 128, 98 142 C95 149, 104 156, 118 154 C130 152, 138 140, 134 130 Z"
          fill="#5C3A27"
          stroke="#181424"
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
        <path
          d="M108 146 L104 151 M115 148 L113 153"
          stroke="#181424"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>

      {/* Hat Accessories (Rendered above head) */}
      {hatId === 'acc_headset_pro' && (
        <g>
          {/* Headband */}
          <path
            d="M47 54 C47 12, 133 12, 133 54"
            fill="none"
            stroke="#181424"
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <path
            d="M47 54 C47 12, 133 12, 133 54"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {/* Ear cups */}
          <rect
            x="39"
            y="43"
            width="13"
            height="23"
            rx="6"
            fill="#4D468E"
            stroke="#181424"
            strokeWidth="3.2"
          />
          <rect
            x="128"
            y="43"
            width="13"
            height="23"
            rx="6"
            fill="#4D468E"
            stroke="#181424"
            strokeWidth="3.2"
          />
          <circle cx="45.5" cy="54.5" r="3" fill="#85D7FF" />
          <circle cx="134.5" cy="54.5" r="3" fill="#85D7FF" />
          {/* Boom mic */}
          <path
            d="M132 63 Q127 81 103 80"
            fill="none"
            stroke="#181424"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <ellipse
            cx="101"
            cy="80"
            rx="5.5"
            ry="3.8"
            fill="#181424"
            stroke="#85D7FF"
            strokeWidth="1.5"
          />
        </g>
      )}

      {hatId === 'acc_hat_fedora' && (
        <g>
          <path
            d="M42 36 Q90 45 138 34 Q129 27 119 27 L112 9 Q90 4 68 9 L61 27 Q51 28 42 36 Z"
            fill="#7D583F"
            stroke="#181424"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <path d="M62 25 Q90 31 118 25" fill="none" stroke="#3B2417" strokeWidth="5.2" />
        </g>
      )}

      {hatId === 'acc_grad_cap' && (
        <g>
          <path
            d="M62 34 C65 21, 115 21, 118 34 Z"
            fill="#2E2759"
            stroke="#181424"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <polygon
            points="90,6 138,20 90,33 42,20"
            fill="#3B3273"
            stroke="#181424"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <circle cx="90" cy="19" r="3.4" fill="#FFCA58" stroke="#181424" strokeWidth="2" />
          <path
            d="M90 19 L128 24 L130 45"
            fill="none"
            stroke="#FFCA58"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="130" cy="47" r="4" fill="#F59E0B" stroke="#181424" strokeWidth="2.2" />
        </g>
      )}

      {hatId === 'acc_crown_exec' && (
        <g>
          <path
            d="M60 35 L56 11 L75 22 L90 6 L105 22 L124 11 L120 35 Z"
            fill="#FFCA58"
            stroke="#181424"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <path d="M60 30 Q90 34 120 30" fill="none" stroke="#B45309" strokeWidth="2.4" />
          <polygon
            points="90,18 95,24 90,29 85,24"
            fill="#10B981"
            stroke="#181424"
            strokeWidth="1.8"
          />
          <circle cx="70" cy="25" r="2.6" fill="#E11D48" stroke="#181424" strokeWidth="1.4" />
          <circle cx="110" cy="25" r="2.6" fill="#38BDF8" stroke="#181424" strokeWidth="1.4" />
        </g>
      )}

      {hatId === 'acc_halo_celestial' && (
        <g>
          <ellipse
            cx="90"
            cy="12"
            rx="27"
            ry="6.5"
            fill="none"
            stroke="#181424"
            strokeWidth="6.5"
          />
          <ellipse
            cx="90"
            cy="12"
            rx="27"
            ry="6.5"
            fill="none"
            stroke="#FFE380"
            strokeWidth="3.5"
          />
          <path
            d="M58 36 C53 28, 56 20, 64 21 C62 27, 64 32, 69 34 Z"
            fill="#FFCA58"
            stroke="#181424"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M122 36 C127 28, 124 20, 116 21 C118 27, 116 32, 111 34 Z"
            fill="#FFCA58"
            stroke="#181424"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon
            points="90,18 94,25 90,31 86,25"
            fill="#38BDF8"
            stroke="#181424"
            strokeWidth="2"
          />
        </g>
      )}
    </svg>
  );
};

export const HeroOtterMascot = HeroGooseMascot;

/**
 * Compact circular river-otter face avatar tinted with the learner's chosen OtterCharacterId.
 */
export const OtterFaceAvatar: React.FC<{
  characterId?: OtterCharacterId | '';
  className?: string;
}> = ({ characterId, className = 'w-7 h-7' }) => {
  const p = getOtterCharacter(characterId).palette;
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={`select-none shrink-0 rounded-full border-[2px] border-[#181424] bg-[#F6F1E5] ${className}`}
    >
      <circle cx="11.5" cy="17.5" r="4.8" fill={p.ear} stroke="#181424" strokeWidth="2.4" />
      <circle cx="36.5" cy="17.5" r="4.8" fill={p.ear} stroke="#181424" strokeWidth="2.4" />
      <ellipse cx="24" cy="26" rx="15.5" ry="14" fill={p.fur} stroke="#181424" strokeWidth="2.6" />
      <path
        d="M11 27 C11 20, 17 19, 21 21 C22.5 19.5, 25.5 19.5, 27 21 C31 19, 37 20, 37 27 C37 35, 31 38.5, 24 38.5 C17 38.5, 11 35, 11 27 Z"
        fill={p.muzzle}
      />
      <ellipse cx="14.5" cy="29.5" rx="3" ry="1.8" fill={p.blush} opacity="0.55" />
      <ellipse cx="33.5" cy="29.5" rx="3" ry="1.8" fill={p.blush} opacity="0.55" />
      <circle cx="18.2" cy="23.6" r="2.5" fill="#181424" />
      <circle cx="29.8" cy="23.6" r="2.5" fill="#181424" />
      <circle cx="17.5" cy="22.8" r="0.9" fill="#FFFFFF" />
      <circle cx="29.1" cy="22.8" r="0.9" fill="#FFFFFF" />
      <ellipse cx="24" cy="27.2" rx="3.8" ry="2.5" fill={p.nose} />
      <path
        d="M24 29.5 L24 32 M24 32 Q21.5 34.2 19.5 32.8 M24 32 Q26.5 34.2 28.5 32.8"
        fill="none"
        stroke="#181424"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * Top-right detective office otter duo holding an unfolded map beside the speech bubble.
 */
export const DetectiveDuoMascots: React.FC<{ className?: string }> = ({
  className = 'w-40 h-28 sm:w-48 sm:h-32',
}) => (
  <svg
    viewBox="0 0 240 165"
    aria-hidden="true"
    className={`select-none pointer-events-none drop-shadow-[0_4px_0_rgba(24,20,36,0.28)] ${className}`}
  >
    {/* Left Chestnut River Otter with Fedora */}
    <g>
      {/* Cute Otter Feet */}
      <ellipse cx="52" cy="153" rx="9" ry="5" fill="#4D3021" stroke="#181424" strokeWidth="3" />
      <ellipse cx="78" cy="153" rx="9" ry="5" fill="#4D3021" stroke="#181424" strokeWidth="3" />
      {/* Otter Ears */}
      <circle cx="42" cy="54" r="6" fill="#8E6144" stroke="#181424" strokeWidth="3" />
      <circle cx="90" cy="54" r="6" fill="#8E6144" stroke="#181424" strokeWidth="3" />
      {/* Body + Head */}
      <path
        d="M36 146 C36 102, 42 54, 66 52 C90 50, 96 100, 96 146 Z"
        fill="#9C6E4F"
        stroke="#181424"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Cream Belly & Muzzle */}
      <ellipse cx="66" cy="120" rx="18" ry="22" fill="#F4E5CE" />
      <ellipse cx="66" cy="76" rx="23" ry="17" fill="#FDF4E6" />
      {/* Eyes */}
      <circle cx="55" cy="68" r="4.2" fill="#181424" />
      <circle cx="77" cy="68" r="4.2" fill="#181424" />
      <circle cx="53.8" cy="66.6" r="1.4" fill="#FFFFFF" />
      <circle cx="75.8" cy="66.6" r="1.4" fill="#FFFFFF" />
      {/* Nose & Whiskers */}
      <ellipse cx="66" cy="75" rx="6" ry="4" fill="#2A1912" />
      <path d="M66 79 L66 84 M66 84 Q61 87 58 84 M66 84 Q71 87 74 84" fill="none" stroke="#181424" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M46 76 L34 75 M47 81 L36 83 M86 76 L98 75 M85 81 L96 83" stroke="#5D4234" strokeWidth="1.6" strokeLinecap="round" />
      {/* Brown Fedora Hat */}
      <path
        d="M30 48 Q66 56 100 46 Q94 40 85 40 L80 22 Q66 18 52 22 L47 40 Q38 41 30 48 Z"
        fill="#7D583F"
        stroke="#181424"
        strokeWidth="3.6"
        strokeLinejoin="round"
      />
      <path d="M48 39 Q66 44 84 39" fill="none" stroke="#3B2417" strokeWidth="4.5" />
    </g>

    {/* Right Caramel-Taupe Otter with Detective Cap & Scarf */}
    <g>
      {/* Cute Otter Feet */}
      <ellipse cx="146" cy="153" rx="9" ry="5" fill="#4D3021" stroke="#181424" strokeWidth="3" />
      <ellipse cx="174" cy="153" rx="9" ry="5" fill="#4D3021" stroke="#181424" strokeWidth="3" />
      {/* Otter Ears */}
      <circle cx="136" cy="55" r="6" fill="#B5835A" stroke="#181424" strokeWidth="3" />
      <circle cx="184" cy="55" r="6" fill="#B5835A" stroke="#181424" strokeWidth="3" />
      {/* Body + Head */}
      <path
        d="M128 146 C128 102, 136 54, 160 52 C184 50, 192 100, 192 146 Z"
        fill="#BA8A62"
        stroke="#181424"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Cream Belly & Muzzle */}
      <ellipse cx="160" cy="120" rx="18" ry="22" fill="#F9EFE0" />
      <ellipse cx="160" cy="77" rx="23" ry="17" fill="#FFF7EB" />
      {/* Eyes */}
      <circle cx="149" cy="69" r="4.2" fill="#181424" />
      <circle cx="171" cy="69" r="4.2" fill="#181424" />
      <circle cx="147.8" cy="67.6" r="1.4" fill="#FFFFFF" />
      <circle cx="169.8" cy="67.6" r="1.4" fill="#FFFFFF" />
      {/* Nose & Whiskers */}
      <ellipse cx="160" cy="76" rx="6" ry="4" fill="#2A1912" />
      <path d="M160 80 L160 85 M160 85 Q155 88 152 85 M160 85 Q165 88 168 85" fill="none" stroke="#181424" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M140 77 L128 76 M141 82 L130 84 M180 77 L192 76 M179 82 L190 84" stroke="#5D4234" strokeWidth="1.6" strokeLinecap="round" />
      {/* Knit Detective Cap */}
      <path
        d="M132 50 C136 28, 184 28, 188 50 Z"
        fill="#5F5A78"
        stroke="#181424"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle cx="160" cy="24" r="5" fill="#5F5A78" stroke="#181424" strokeWidth="3" />
      {/* Emerald Scarf */}
      <path
        d="M136 96 Q160 105 184 96 L182 108 Q160 116 138 108 Z"
        fill="#10B981"
        stroke="#181424"
        strokeWidth="3"
      />
    </g>

    {/* Unfolded Shared Office Map held between them */}
    <path
      d="M54 114 L92 104 L126 112 L172 104 L178 134 L132 142 L94 134 L50 142 Z"
      fill="#ECE5D6"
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
    {/* Cute dark brown otter paws gripping map */}
    <ellipse cx="52" cy="126" rx="10" ry="7" fill="#5C3A27" stroke="#181424" strokeWidth="3.2" />
    <ellipse cx="176" cy="120" rx="10" ry="7" fill="#5C3A27" stroke="#181424" strokeWidth="3.2" />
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
