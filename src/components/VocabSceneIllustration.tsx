import React, { useEffect, useState } from 'react';
import { VisualIconKey } from '../types/game';

interface VocabSceneIllustrationProps {
  imageUrl?: string;
  visualKey: VisualIconKey;
  word: string;
  className?: string;
}

type DuckColorVariant = 'white' | 'blue' | 'gold';
type DuckMood = 'happy' | 'focused' | 'proud' | 'surprised';
type DuckAccessory = 'none' | 'tie' | 'bowtie' | 'glasses' | 'headset' | 'cap';
type DuckWingPose = 'rest' | 'wave' | 'point' | 'hold';

interface OfficeDuckProps {
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
  variant?: DuckColorVariant;
  mood?: DuckMood;
  accessory?: DuckAccessory;
  wingPose?: DuckWingPose;
}

const DUCK_PALETTE: Record<
  DuckColorVariant,
  { body: string; belly: string; wing: string; tuft: string; cheek: string }
> = {
  white: {
    body: '#FFFFFF',
    belly: '#F4F1FA',
    wing: '#EBE7F7',
    tuft: '#FFFFFF',
    cheek: '#FFB0B0',
  },
  blue: {
    body: '#5BA4FA',
    belly: '#C7E2FF',
    wing: '#3F86E0',
    tuft: '#5BA4FA',
    cheek: '#FF9CB5',
  },
  gold: {
    body: '#FFD166',
    belly: '#FFF2C6',
    wing: '#F2B83B',
    tuft: '#FFD166',
    cheek: '#FF9A76',
  },
};

const INK = '#181424';

/**
 * Reusable bold-inked 2D cel-shaded cartoon Office Duck matching the OfficeQuest UI concept.
 * Coordinate origin (0, 0) is the center of the duck's torso so placing ducks in scenes is effortless.
 */
const OfficeDuck: React.FC<OfficeDuckProps> = ({
  x,
  y,
  scale = 1,
  flip = false,
  variant = 'white',
  mood = 'happy',
  accessory = 'tie',
  wingPose = 'rest',
}) => {
  const pal = DUCK_PALETTE[variant];
  const transform = `translate(${x}, ${y}) scale(${flip ? -scale : scale}, ${scale})`;

  return (
    <g transform={transform}>
      {/* Ground shadow */}
      <ellipse cx="0" cy="40" rx="28" ry="6.5" fill="#181424" opacity="0.14" />

      {/* Orange webbed feet */}
      <path
        d="M-14 31 L-16 39 C-22 39 -23 42 -15 42 L-6 42 C-4 42 -5 38 -9 38 L-9 31 Z"
        fill="#FF9838"
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M9 31 L9 38 C5 38 4 42 12 42 L20 42 C24 42 22 38 16 38 L14 31 Z"
        fill="#FF9838"
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Tail feathers */}
      <path
        d="M-24 10 C-36 6 -38 -4 -26 -2 C-31 -8 -24 -12 -18 -4 Z"
        fill={pal.body}
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Plump duck body */}
      <ellipse
        cx="0"
        cy="12"
        rx="26"
        ry="24"
        fill={pal.body}
        stroke={INK}
        strokeWidth="2.8"
      />
      {/* Soft belly highlight */}
      <ellipse cx="4" cy="17" rx="16" ry="15" fill={pal.belly} />

      {/* Back/left wing (for wave or hold) */}
      {wingPose === 'wave' && (
        <path
          d="M-21 4 C-36 -6 -40 -22 -28 -24 C-20 -25 -16 -12 -14 0 Z"
          fill={pal.wing}
          stroke={INK}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      )}

      {/* Collar / Office Neckwear */}
      {accessory === 'tie' && (
        <g>
          <path
            d="M-11 -4 L0 2 L11 -4 L7 3 L-7 3 Z"
            fill="#FFFFFF"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M-3 1 L3 1 L6 18 L0 24 L-6 18 Z"
            fill="#F2685B"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="1.5" r="3" fill="#D94B3E" stroke={INK} strokeWidth="1.8" />
        </g>
      )}
      {accessory === 'bowtie' && (
        <g>
          <path
            d="M-13 -3 L0 3 L-13 9 Z M13 -3 L0 3 L13 9 Z"
            fill="#52E09A"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="3" r="3.6" fill="#FFCA58" stroke={INK} strokeWidth="2" />
        </g>
      )}

      {/* Duck Head */}
      <circle
        cx="2"
        cy="-24"
        r="21"
        fill={pal.body}
        stroke={INK}
        strokeWidth="2.8"
      />
      {/* Cute head feather tuft */}
      <path
        d="M-2 -44 C-5 -54 4 -55 5 -45 C9 -53 16 -49 10 -42"
        fill={pal.tuft}
        stroke={INK}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Cap accessory */}
      {accessory === 'cap' && (
        <g>
          <path
            d="M-16 -36 C-14 -52 16 -52 19 -36 Z"
            fill="#4D468E"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M-17 -36 L27 -34 C28 -30 22 -28 14 -30 L-16 -33 Z"
            fill="#FFCA58"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="1" cy="-48" r="3" fill="#FFCA58" stroke={INK} strokeWidth="1.8" />
        </g>
      )}

      {/* Headset accessory */}
      {accessory === 'headset' && (
        <g>
          <path
            d="M-19 -24 C-19 -48 22 -48 22 -24"
            fill="none"
            stroke="#4D468E"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M-19 -24 C-19 -48 22 -48 22 -24"
            fill="none"
            stroke={INK}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <rect
            x="-23"
            y="-31"
            width="8"
            height="14"
            rx="4"
            fill="#4D94F0"
            stroke={INK}
            strokeWidth="2.2"
          />
          <path
            d="M-18 -18 C-14 -10 2 -9 12 -12"
            fill="none"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="13" cy="-12" r="3" fill="#52E09A" stroke={INK} strokeWidth="1.8" />
        </g>
      )}

      {/* Rosy cheek */}
      <ellipse cx="-5" cy="-18" rx="4.5" ry="2.8" fill={pal.cheek} opacity="0.65" />

      {/* Eyes based on mood */}
      {mood === 'happy' && (
        <g>
          <circle cx="-4" cy="-27" r="3.4" fill={INK} />
          <circle cx="-5" cy="-28.3" r="1.2" fill="#FFFFFF" />
          <circle cx="11" cy="-27" r="3.4" fill={INK} />
          <circle cx="10" cy="-28.3" r="1.2" fill="#FFFFFF" />
        </g>
      )}
      {mood === 'proud' && (
        <g>
          <path
            d="M-8 -26 C-6 -30 -1 -30 0 -26"
            fill="none"
            stroke={INK}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M7 -26 C9 -30 14 -30 15 -26"
            fill="none"
            stroke={INK}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>
      )}
      {mood === 'focused' && (
        <g>
          <circle cx="-4" cy="-26" r="3.2" fill={INK} />
          <circle cx="-5" cy="-27.2" r="1.1" fill="#FFFFFF" />
          <circle cx="11" cy="-26" r="3.2" fill={INK} />
          <circle cx="10" cy="-27.2" r="1.1" fill="#FFFFFF" />
          <path d="M-9 -33 L0 -31" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M7 -31 L16 -33" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
      {mood === 'surprised' && (
        <g>
          <circle cx="-4" cy="-27" r="4.4" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
          <circle cx="-3.5" cy="-27" r="2" fill={INK} />
          <circle cx="11" cy="-27" r="4.4" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
          <circle cx="11.5" cy="-27" r="2" fill={INK} />
        </g>
      )}

      {/* Glasses accessory */}
      {accessory === 'glasses' && (
        <g>
          <circle
            cx="-4"
            cy="-26.5"
            r="6.5"
            fill="#FFFFFF"
            fillOpacity="0.35"
            stroke="#4D468E"
            strokeWidth="2.4"
          />
          <circle
            cx="11"
            cy="-26.5"
            r="6.5"
            fill="#FFFFFF"
            fillOpacity="0.35"
            stroke="#4D468E"
            strokeWidth="2.4"
          />
          <path d="M2.5 -26.5 L4.5 -26.5" stroke="#4D468E" strokeWidth="2.4" />
        </g>
      )}

      {/* Signature cartoon orange duck bill */}
      <path
        d="M8 -21 C20 -23 28 -18 27 -13 C26 -8 15 -7 7 -11 C4 -13 4 -19 8 -21 Z"
        fill="#FF9838"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M11 -14 C16 -13 21 -14 24 -16"
        fill="none"
        stroke={INK}
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Foreground Wing based on pose */}
      {wingPose === 'rest' && (
        <path
          d="M-14 4 C-22 10 -20 24 -8 25 C0 26 4 17 0 9 C-3 3 -10 1 -14 4 Z"
          fill={pal.wing}
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {wingPose === 'wave' && (
        <path
          d="M-12 6 C-18 14 -14 24 -4 24 C3 24 6 16 1 9 Z"
          fill={pal.wing}
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {wingPose === 'point' && (
        <path
          d="M10 4 C22 -2 34 -4 37 2 C39 8 28 14 14 14 Z"
          fill={pal.wing}
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {wingPose === 'hold' && (
        <path
          d="M10 6 C20 6 29 10 28 16 C27 22 15 22 8 16 Z"
          fill={pal.wing}
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
};

export const VocabSceneIllustration: React.FC<VocabSceneIllustrationProps> = ({
  imageUrl,
  visualKey,
  word,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  if (imageUrl && !imgError) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_4px_0_#181424] dark:shadow-[0_4px_0_#0D0C18] bg-white aspect-[4/3] ${className}`}
      >
        <img
          src={imageUrl}
          alt={`Minh họa chú vịt công sở cho từ ${word}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.04]"
        />
      </div>
    );
  }

  const wLower = word.toLowerCase();

  // Unified OfficeQuest cartoon card frame
  const renderCardFrame = (skyColor = '#EEF4FF', floorColor = '#E7E2F7') => (
    <>
      <rect width="320" height="240" fill="#EAE5F5" />
      <rect
        x="10"
        y="10"
        width="300"
        height="220"
        rx="16"
        fill={skyColor}
        stroke={INK}
        strokeWidth="3"
      />
      {/* Soft office floor band */}
      <path
        d="M11.5 176 L308.5 176 L308.5 214 C308.5 222 302 228.5 294 228.5 L26 228.5 C18 228.5 11.5 222 11.5 214 Z"
        fill={floorColor}
      />
      <line x1="12" y1="176" x2="308" y2="176" stroke={INK} strokeWidth="2.2" opacity="0.22" />
      {/* Playful corner star & emerald badge */}
      <path
        d="M29 20 L31.2 25 L36.5 27 L31.2 29 L29 34 L26.8 29 L21.5 27 L26.8 25 Z"
        fill="#FFCA58"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="292" cy="26" r="4.5" fill="#52E09A" stroke={INK} strokeWidth="1.8" />
    </>
  );

  const renderSceneSvg = () => {
    // --- SPECIFIC KEYWORD OFFICE DUCK SCENES ---
    if (wLower.includes('department') || wLower.includes('team') || wLower.includes('onboarding')) {
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full">
          {renderCardFrame('#F0F4FF', '#E4DEF6')}
          {/* Office org chart / welcome board behind ducks */}
          <rect
            x="92"
            y="26"
            width="136"
            height="68"
            rx="12"
            fill="#FFFFFF"
            stroke={INK}
            strokeWidth="2.8"
          />
          <rect x="132" y="36" width="56" height="16" rx="6" fill="#FFCA58" stroke={INK} strokeWidth="2" />
          <path d="M160 52 V64 M120 64 H200 M120 64 V72 M160 64 V72 M200 64 V72" stroke={INK} strokeWidth="2.2" />
          <rect x="108" y="72" width="24" height="13" rx="4" fill="#52E09A" stroke={INK} strokeWidth="1.8" />
          <rect x="148" y="72" width="24" height="13" rx="4" fill="#4D94F0" stroke={INK} strokeWidth="1.8" />
          <rect x="188" y="72" width="24" height="13" rx="4" fill="#F2685B" stroke={INK} strokeWidth="1.8" />

          {/* Three friendly office ducks welcoming each other */}
          <OfficeDuck x={84} y={162} scale={0.86} variant="blue" mood="happy" accessory="tie" wingPose="wave" />
          <OfficeDuck x={162} y={158} scale={0.94} variant="white" mood="proud" accessory="bowtie" wingPose="rest" />
          <OfficeDuck x={238} y={164} scale={0.84} flip variant="gold" mood="happy" accessory="glasses" wingPose="wave" />
        </svg>
      );
    }

    if (wLower.includes('attach') || wLower.includes('follow up') || wLower.includes('loop in')) {
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full">
          {renderCardFrame('#EEF6FF', '#E3E0F5')}
          {/* Flying paper-plane email & attachment envelope */}
          <path
            d="M162 66 C192 48 228 48 258 58"
            fill="none"
            stroke="#4D468E"
            strokeWidth="2.6"
            strokeDasharray="6 5"
            strokeLinecap="round"
          />
          <g transform="translate(226, 36) rotate(-8)">
            <rect x="0" y="0" width="58" height="40" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" />
            <path d="M2 4 L29 24 L56 4" fill="none" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="52" cy="6" r="10" fill="#52E09A" stroke={INK} strokeWidth="2.2" />
            <path d="M48 6 L51 9 L56 3" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
          </g>
          {/* Office desk + laptop */}
          <rect x="150" y="152" width="136" height="44" rx="10" fill="#D9B282" stroke={INK} strokeWidth="2.8" />
          <path d="M174 152 L182 114 H246 L238 152 Z" fill="#4D468E" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="184" y="121" width="52" height="24" rx="4" fill="#9EEAC2" stroke={INK} strokeWidth="1.8" />
          <rect x="166" y="152" width="82" height="8" rx="4" fill="#C9C4E4" stroke={INK} strokeWidth="2.4" />
          {/* Bespectacled White Duck sending email */}
          <OfficeDuck x={108} y={154} scale={1.06} variant="white" mood="focused" accessory="glasses" wingPose="point" />
        </svg>
      );
    }

    if (wLower.includes('bottleneck') || wLower.includes('contingency') || wLower.includes('risk')) {
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full">
          {renderCardFrame('#FFF6E8', '#EAE2F3')}
          {/* Warning cone & backup plan board */}
          <rect x="182" y="42" width="102" height="72" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth="2.8" />
          <path d="M198 64 H268" stroke="#F2685B" strokeWidth="4" strokeLinecap="round" />
          <path d="M198 82 H246" stroke="#FFCA58" strokeWidth="4" strokeLinecap="round" />
          <path d="M198 98 H262" stroke="#52E09A" strokeWidth="4" strokeLinecap="round" />
          {/* Safety triangle sign */}
          <path
            d="M250 132 L278 182 H222 Z"
            fill="#FFCA58"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M250 148 V164" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="250" cy="173" r="2.6" fill={INK} />
          {/* Detective / cap Duck solving bottleneck */}
          <OfficeDuck x={108} y={156} scale={1.08} variant="white" mood="surprised" accessory="cap" wingPose="point" />
        </svg>
      );
    }

    if (wLower.includes('annual leave') || wLower.includes('reschedule') || wLower.includes('extension')) {
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full">
          {renderCardFrame('#EDFBF4', '#E6E2F6')}
          {/* Big Office Wall Calendar */}
          <rect x="166" y="40" width="116" height="106" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth="2.8" />
          <path d="M166 54 C166 46 172 40 180 40 H268 C276 40 282 46 282 54 V70 H166 Z" fill="#4D468E" stroke={INK} strokeWidth="2.8" />
          <rect x="190" y="32" width="10" height="18" rx="5" fill="#FFCA58" stroke={INK} strokeWidth="2.2" />
          <rect x="248" y="32" width="10" height="18" rx="5" fill="#FFCA58" stroke={INK} strokeWidth="2.2" />
          {[0, 1, 2].map((col) =>
            [0, 1].map((row) => (
              <rect
                key={`${col}-${row}`}
                x={182 + col * 30}
                y={82 + row * 28}
                width="22"
                height="20"
                rx="5"
                fill={col === 2 && row === 0 ? '#52E09A' : '#EFEAF8'}
                stroke={INK}
                strokeWidth="2"
              />
            ))
          )}
          {/* Curved reschedule arrow */}
          <path
            d="M210 100 C222 126 248 122 256 106"
            fill="none"
            stroke="#F2685B"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <OfficeDuck x={98} y={156} scale={1.08} variant="gold" mood="happy" accessory="tie" wingPose="point" />
        </svg>
      );
    }

    if (wLower.includes('running late') || wLower.includes('deadline') || wLower.includes('urgent')) {
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full">
          {renderCardFrame('#FFF2EE', '#EAE2F5')}
          {/* Giant ringing alarm clock */}
          <circle cx="230" cy="108" r="44" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          <circle cx="230" cy="108" r="34" fill="#FFF8E2" stroke={INK} strokeWidth="2" />
          <circle cx="198" cy="70" r="12" fill="#F2685B" stroke={INK} strokeWidth="2.6" />
          <circle cx="262" cy="70" r="12" fill="#F2685B" stroke={INK} strokeWidth="2.6" />
          <path d="M230 108 V86 M230 108 L248 118" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="230" cy="108" r="4" fill="#F2685B" stroke={INK} strokeWidth="1.8" />
          {/* Speed lines */}
          <path d="M36 130 H64 M28 148 H58 M40 166 H66" stroke="#4D468E" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
          {/* Hurrying Blue Duck with coffee/briefcase */}
          <OfficeDuck x={118} y={156} scale={1.06} variant="blue" mood="surprised" accessory="tie" wingPose="wave" />
        </svg>
      );
    }

    // --- 12 VISUAL ICON KEY OFFICE DUCK SCENES ---
    switch (visualKey) {
      case 'handshake':
        return (
          <svg viewBox="0 0 320 240" className="w-full h-full">
            {renderCardFrame('#EEF6FF', '#E4DFF6')}
            {/* Celebration sparkles */}
            <path
              d="M160 36 L163 44 L171 47 L163 50 L160 58 L157 50 L149 47 L157 44 Z"
              fill="#FFCA58"
              stroke={INK}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="132" cy="54" r="4" fill="#52E09A" stroke={INK} strokeWidth="1.6" />
            <circle cx="188" cy="54" r="4" fill="#4D94F0" stroke={INK} strokeWidth="1.6" />
            {/* Speech bubble with heart/check */}
            <rect x="128" y="68" width="64" height="34" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" />
            <path d="M148 85 L157 93 L173 76" fill="none" stroke="#30B574" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
            {/* Two partner ducks greeting / shaking wings */}
            <OfficeDuck x={98} y={156} scale={1.04} variant="white" mood="happy" accessory="tie" wingPose="hold" />
            <OfficeDuck x={222} y={156} scale={1.04} flip variant="gold" mood="proud" accessory="bowtie" wingPose="hold" />
            {/* Joined wings glow badge */}
            <circle cx="160" cy="166" r="14" fill="#FFCA58" stroke={INK} strokeWidth="2.5" />
            <path d="M153 166 L158 171 L167 161" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );

      case 'coffee':
        return (
          <svg viewBox="0 0 320 240" className="w-full h-full">
            {renderCardFrame('#FFF7E8', '#EAE2F3')}
            {/* Pantry round table */}
            <ellipse cx="160" cy="176" rx="68" ry="16" fill="#D9B282" stroke={INK} strokeWidth="2.8" />
            <rect x="150" y="188" width="20" height="32" fill="#B68B5A" stroke={INK} strokeWidth="2.6" />
            {/* Two Office Ducks chatting over coffee */}
            <OfficeDuck x={88} y={154} scale={0.98} variant="white" mood="happy" accessory="tie" wingPose="hold" />
            <OfficeDuck x={232} y={154} scale={0.98} flip variant="blue" mood="proud" accessory="bowtie" wingPose="hold" />
            {/* Two steaming coffee mugs on table */}
            <g transform="translate(128, 146)">
              <rect x="0" y="0" width="24" height="24" rx="6" fill="#4D468E" stroke={INK} strokeWidth="2.4" />
              <path d="M24 5 C31 5 31 18 24 18" fill="none" stroke={INK} strokeWidth="2.4" />
              <path d="M8 -6 C6 -12 11 -14 9 -20 M16 -5 C14 -11 19 -13 17 -19" fill="none" stroke="#FF9838" strokeWidth="2.2" strokeLinecap="round" />
            </g>
            <g transform="translate(168, 146)">
              <rect x="0" y="0" width="24" height="24" rx="6" fill="#52E09A" stroke={INK} strokeWidth="2.4" />
              <path d="M0 5 C-7 5 -7 18 0 18" fill="none" stroke={INK} strokeWidth="2.4" />
              <path d="M10 -6 C8 -12 13 -14 11 -20" fill="none" stroke="#FF9838" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          </svg>
        );

      case 'calendar':
        return (
          <svg viewBox="0 0 320 240" className="w-full h-full">
            {renderCardFrame('#EEF6FF', '#E5E0F6')}
            {/* Crisp office calendar */}
            <rect x="166" y="42" width="114" height="106" rx="14" fill="#FFFFFF" stroke={INK} strokeWidth="2.8" />
            <path d="M166 56 C166 48 172 42 180 42 H266 C274 42 280 48 280 56 V72 H166 Z" fill="#F2685B" stroke={INK} strokeWidth="2.8" />
            <rect x="190" y="34" width="10" height="18" rx="5" fill="#FFCA58" stroke={INK} strokeWidth="2.2" />
            <rect x="246" y="34" width="10" height="18" rx="5" fill="#FFCA58" stroke={INK} strokeWidth="2.2" />
            {[0, 1, 2].map((col) =>
              [0, 1].map((row) => (
                <rect
                  key={`${col}-${row}`}
                  x={180 + col * 30}
                  y={84 + row * 28}
                  width="22"
                  height="20"
                  rx="5"
                  fill={col === 1 && row === 1 ? '#FFCA58' : '#EFEAF8'}
                  stroke={INK}
                  strokeWidth="2"
                />
              ))
            )}
            <OfficeDuck x={98} y={156} scale={1.08} variant="white" mood="happy" accessory="glasses" wingPose="point" />
          </svg>
        );

      case 'mail':
        return (
          <svg viewBox="0 0 320 240" className="w-full h-full">
            {renderCardFrame('#EFF5FF', '#E4E0F6')}
            {/* Floating giant mail envelope */}
            <g transform="translate(168, 52)">
              <rect x="0" y="0" width="112" height="76" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth="2.8" />
              <path d="M4 6 L56 44 L108 6" fill="none" stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <circle cx="102" cy="8" r="14" fill="#F2685B" stroke={INK} strokeWidth="2.4" />
              <text x="102" y="13" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="900">1</text>
            </g>
            {/* Paper airplane */}
            <path d="M138 56 L172 44 L152 72 L148 61 Z" fill="#52E09A" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <OfficeDuck x={96} y={156} scale={1.08} variant="blue" mood="focused" accessory="glasses" wingPose="point" />
          </svg>
        );

      case 'chart':
        return (
          <svg viewBox="0 0 320 240" className="w-full h-full">
            {renderCardFrame('#EEFBF4', '#E5E1F6')}
            {/* Whiteboard stand with soaring KPI chart */}
            <line x1="218" y1="142" x2="202" y2="196" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
            <line x1="234" y1="142" x2="250" y2="196" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
            <rect x="162" y="40" width="124" height="104" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth="2.8" />
            <rect x="180" y="102" width="18" height="28" rx="4" fill="#4D94F0" stroke={INK} strokeWidth="2" />
            <rect x="206" y="84" width="18" height="46" rx="4" fill="#FFCA58" stroke={INK} strokeWidth="2" />
            <rect x="232" y="64" width="18" height="66" rx="4" fill="#52E09A" stroke={INK} strokeWidth="2" />
            <path d="M180 94 L212 76 L246 52 L268 58" fill="none" stroke="#4D468E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="268" cy="58" r="5" fill="#F2685B" stroke={INK} strokeWidth="1.8" />
            {/* Presenting Golden Duck */}
            <OfficeDuck x={96} y={156} scale={1.08} variant="white" mood="proud" accessory="bowtie" wingPose="point" />
          </svg>
        );

      case 'mic':
        return (
          <svg viewBox="0 0 320 240" className="w-full h-full">
            {renderCardFrame('#F1EEFF', '#E3DDF6')}
            {/* Podcast / Presentation Desk & Studio Mic */}
            <rect x="172" y="150" width="112" height="48" rx="10" fill="#4D468E" stroke={INK} strokeWidth="2.8" />
            <rect x="210" y="76" width="28" height="48" rx="14" fill="#FFCA58" stroke={INK} strokeWidth="2.8" />
            <path d="M210 92 H238 M210 104 H238" stroke={INK} strokeWidth="2" />
            <path d="M202 108 C202 128 246 128 246 108" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
            <line x1="224" y1="126" x2="224" y2="150" stroke={INK} strokeWidth="3.2" />
            {/* Sound waves */}
            <path d="M186 86 C178 96 178 110 186 120" fill="none" stroke="#52E09A" strokeWidth="3" strokeLinecap="round" />
            <path d="M262 86 C270 96 270 110 262 120" fill="none" stroke="#52E09A" strokeWidth="3" strokeLinecap="round" />
            {/* Headset Duck speaking confidently */}
            <OfficeDuck x={106} y={156} scale={1.08} variant="white" mood="happy" accessory="headset" wingPose="wave" />
          </svg>
        );

      case 'contract':
        return (
          <svg viewBox="0 0 320 240" className="w-full h-full">
            {renderCardFrame('#FFF9EC', '#E7E2F6')}
            {/* Signed Contract Document with Gold Wax Seal */}
            <rect x="174" y="38" width="102" height="128" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth="2.8" />
            <rect x="190" y="54" width="68" height="10" rx="5" fill="#4D468E" />
            <rect x="190" y="74" width="70" height="6" rx="3" fill="#CFC9E8" />
            <rect x="190" y="88" width="58" height="6" rx="3" fill="#CFC9E8" />
            <rect x="190" y="102" width="64" height="6" rx="3" fill="#CFC9E8" />
            {/* Signature scribble */}
            <path d="M190 132 C200 120 212 142 224 128 C230 122 238 134 244 130" fill="none" stroke="#4D468E" strokeWidth="2.6" strokeLinecap="round" />
            {/* Gold Seal */}
            <circle cx="256" cy="142" r="15" fill="#FFCA58" stroke={INK} strokeWidth="2.4" />
            <path d="M249 142 L254 147 L263 137" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            {/* Executive Duck */}
            <OfficeDuck x={100} y={156} scale={1.08} variant="gold" mood="proud" accessory="glasses" wingPose="point" />
          </svg>
        );

      case 'globe':
        return (
          <svg viewBox="0 0 320 240" className="w-full h-full">
            {renderCardFrame('#EAF7FF', '#E2E0F5')}
            {/* Cartoon Globe */}
            <circle cx="226" cy="104" r="48" fill="#4D94F0" stroke={INK} strokeWidth="2.8" />
            <path d="M194 82 C208 76 218 86 214 98 C210 108 196 106 190 96 Z" fill="#52E09A" stroke={INK} strokeWidth="2" />
            <path d="M226 70 C244 68 258 84 252 104 C244 114 232 108 228 96 Z" fill="#52E09A" stroke={INK} strokeWidth="2" />
            <path d="M214 118 C228 114 242 126 236 142 C224 146 210 136 214 118 Z" fill="#52E09A" stroke={INK} strokeWidth="2" />
            <ellipse cx="226" cy="104" rx="48" ry="18" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeDasharray="5 4" opacity="0.8" />
            {/* Global communicator duck */}
            <OfficeDuck x={102} y={156} scale={1.08} variant="white" mood="happy" accessory="headset" wingPose="wave" />
          </svg>
        );

      case 'shield':
        return (
          <svg viewBox="0 0 320 240" className="w-full h-full">
            {renderCardFrame('#EEFAF5', '#E5E1F6')}
            {/* Emerald Shield Badge */}
            <path
              d="M226 44 L274 62 V108 C274 142 252 164 226 174 C200 164 178 142 178 108 V62 Z"
              fill="#52E09A"
              stroke={INK}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M226 56 L262 70 V106 C262 132 246 150 226 158 C206 150 190 132 190 106 V70 Z"
              fill="#FFFFFF"
              fillOpacity="0.35"
            />
            <path d="M208 108 L221 121 L247 92" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Guardian Office Duck */}
            <OfficeDuck x={104} y={156} scale={1.08} variant="blue" mood="proud" accessory="cap" wingPose="point" />
          </svg>
        );

      case 'clock':
        return (
          <svg viewBox="0 0 320 240" className="w-full h-full">
            {renderCardFrame('#FFF5EA', '#E6E1F6')}
            {/* Office wall clock */}
            <circle cx="226" cy="100" r="46" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
            <circle cx="226" cy="100" r="38" fill="#EEF4FF" stroke={INK} strokeWidth="1.8" />
            <circle cx="226" cy="68" r="2.8" fill={INK} />
            <circle cx="258" cy="100" r="2.8" fill={INK} />
            <circle cx="226" cy="132" r="2.8" fill={INK} />
            <circle cx="194" cy="100" r="2.8" fill={INK} />
            <path d="M226 100 V78 M226 100 L246 108" stroke="#4D468E" strokeWidth="4" strokeLinecap="round" />
            <circle cx="226" cy="100" r="4.5" fill="#FFCA58" stroke={INK} strokeWidth="2" />
            <OfficeDuck x={102} y={156} scale={1.08} variant="white" mood="focused" accessory="tie" wingPose="point" />
          </svg>
        );

      case 'target':
        return (
          <svg viewBox="0 0 320 240" className="w-full h-full">
            {renderCardFrame('#FFF2F2', '#E5E1F6')}
            {/* Bullseye Target + Golden Arrow */}
            <circle cx="228" cy="104" r="46" fill="#F2685B" stroke={INK} strokeWidth="2.8" />
            <circle cx="228" cy="104" r="32" fill="#FFFFFF" stroke={INK} strokeWidth="2.4" />
            <circle cx="228" cy="104" r="18" fill="#FFCA58" stroke={INK} strokeWidth="2.4" />
            <circle cx="228" cy="104" r="7" fill="#52E09A" stroke={INK} strokeWidth="2" />
            {/* Arrow hitting bullseye */}
            <line x1="230" y1="102" x2="278" y2="54" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M268 50 L282 50 L278 64 Z" fill="#4D468E" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <OfficeDuck x={102} y={156} scale={1.08} variant="gold" mood="proud" accessory="bowtie" wingPose="wave" />
          </svg>
        );

      case 'briefcase':
      default:
        return (
          <svg viewBox="0 0 320 240" className="w-full h-full">
            {renderCardFrame('#F0F2FF', '#E5E0F6')}
            {/* Classic Office Briefcase + Star */}
            <g transform="translate(174, 98)">
              <path d="M32 0 V-14 C32 -20 68 -20 68 -14 V0" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
              <rect x="0" y="0" width="100" height="72" rx="12" fill="#4D468E" stroke={INK} strokeWidth="3" />
              <path d="M0 24 H100" stroke={INK} strokeWidth="2.6" />
              <rect x="42" y="16" width="16" height="16" rx="4" fill="#FFCA58" stroke={INK} strokeWidth="2.4" />
            </g>
            {/* Floating gold coin/star above briefcase */}
            <circle cx="224" cy="54" r="14" fill="#FFCA58" stroke={INK} strokeWidth="2.4" />
            <path d="M224 46 L226.4 51.5 L232 52.2 L227.8 56 L229 61.5 L224 58.6 L219 61.5 L220.2 56 L216 52.2 L221.6 51.5 Z" fill="#FFFFFF" />
            {/* Confident Office Duck */}
            <OfficeDuck x={102} y={156} scale={1.08} variant="white" mood="happy" accessory="tie" wingPose="wave" />
          </svg>
        );
    }
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_4px_0_#181424] dark:shadow-[0_4px_0_#0D0C18] bg-[#EAE5F5] aspect-[4/3] ${className}`}
      role="img"
      aria-label={`Minh họa chú vịt công sở cho từ ${word}`}
    >
      {renderSceneSvg()}
    </div>
  );
};
