import { OtterCharacterId } from '../types/game';

export interface OtterCharacterPalette {
  fur: string;
  furDark: string;
  ear: string;
  earInner: string;
  highlight: string;
  belly: string;
  chestTuft: string;
  muzzle: string;
  blush: string;
  nose: string;
  paw: string;
}

export interface OtterCharacterDef {
  id: OtterCharacterId;
  nameVi: string;
  nickname: string;
  roleVi: string;
  traitVi: string;
  accentBg: string;
  accentText: string;
  palette: OtterCharacterPalette;
}

export const OTTER_CHARACTERS: OtterCharacterDef[] = [
  {
    id: 'river_classic',
    nameVi: 'Rái Cá Hạt Dẻ',
    nickname: 'Milo',
    roleVi: 'Chuyên viên chuẩn mực',
    traitVi: 'Ấm áp, điềm tĩnh, giao tiếp lịch thiệp trong mọi cuộc họp.',
    accentBg: 'bg-[#FFE380]',
    accentText: 'text-[#8C5300]',
    palette: {
      fur: '#9C6E4F',
      furDark: '#7E5338',
      ear: '#8E6144',
      earInner: '#3A2218',
      highlight: '#B98A68',
      belly: '#F4E5CE',
      chestTuft: '#E4CFAF',
      muzzle: '#FDF4E6',
      blush: '#F6B8A3',
      nose: '#2A1912',
      paw: '#6B4229',
    },
  },
  {
    id: 'golden_honey',
    nameVi: 'Rái Cá Mật Ong',
    nickname: 'Sunny',
    roleVi: 'Người truyền năng lượng',
    traitVi: 'Năng động, sáng tạo, tự tin bắt chuyện và thuyết trình.',
    accentBg: 'bg-[#FFCA58]',
    accentText: 'text-[#7C4700]',
    palette: {
      fur: '#C88942',
      furDark: '#A36928',
      ear: '#B87A35',
      earInner: '#4A2C12',
      highlight: '#E3AD66',
      belly: '#FFF2D6',
      chestTuft: '#EED4A0',
      muzzle: '#FFF9EC',
      blush: '#FAA99A',
      nose: '#361E11',
      paw: '#8C561E',
    },
  },
  {
    id: 'mist_silver',
    nameVi: 'Rái Cá Sương Khói',
    nickname: 'Lumi',
    roleVi: 'Chuyên gia phân tích',
    traitVi: 'Tỉ mỉ ngữ pháp, tư duy mạch lạc và ghi nhớ từ vựng bền bỉ.',
    accentBg: 'bg-[#CFC8F3]',
    accentText: 'text-[#392F75]',
    palette: {
      fur: '#868092',
      furDark: '#666073',
      ear: '#756F80',
      earInner: '#2D2936',
      highlight: '#A9A3B5',
      belly: '#F1EFF7',
      chestTuft: '#DBD6EA',
      muzzle: '#FAF9FD',
      blush: '#F5B5C6',
      nose: '#25212E',
      paw: '#555061',
    },
  },
  {
    id: 'espresso_scholar',
    nameVi: 'Rái Cá Cà Phê',
    nickname: 'Mocha',
    roleVi: 'Thủ lĩnh dự án',
    traitVi: 'Bản lĩnh, tập trung cao độ, vững vàng đàm phán và dẫn dắt.',
    accentBg: 'bg-[#52E09A]',
    accentText: 'text-[#0E4A2C]',
    palette: {
      fur: '#6E4A36',
      furDark: '#523424',
      ear: '#5E3D2B',
      earInner: '#28170F',
      highlight: '#8E654D',
      belly: '#EFE0CF',
      chestTuft: '#DBC3A9',
      muzzle: '#FAF0E4',
      blush: '#F0A495',
      nose: '#1F120C',
      paw: '#452A1C',
    },
  },
];

export const OTTER_CHARACTER_IDS: ReadonlySet<OtterCharacterId> = new Set(
  OTTER_CHARACTERS.map((c) => c.id)
);

export function isValidOtterCharacterId(value: unknown): value is OtterCharacterId {
  return typeof value === 'string' && OTTER_CHARACTER_IDS.has(value as OtterCharacterId);
}

export function getOtterCharacter(id?: string | null): OtterCharacterDef {
  return OTTER_CHARACTERS.find((c) => c.id === id) ?? OTTER_CHARACTERS[0];
}
