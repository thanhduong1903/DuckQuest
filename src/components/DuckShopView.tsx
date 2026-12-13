import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Coffee,
  Eye,
  Heart,
  Lock,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  Ticket,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  DUCK_SHOP_CATEGORIES,
  DUCK_SHOP_ITEMS,
  evaluateShopItemUnlock,
  getEquippedTitleLabel,
  getFrameStyleClasses,
  SHOP_RARITY_META,
  SHOP_RARITY_ORDER,
  XP_PER_DUCK_COIN,
} from '../data/duckShopCatalog';
import {
  DuckShopCategory,
  DuckShopItem,
  EquippedCosmetics,
  OtterCharacterId,
  PlayerProgress,
  ShopItemRarity,
} from '../types/game';
import { audioEngine } from '../utils/audioEngine';
import { getCareerRank } from '../utils/gameTheme';
import { CartoonArrowIcon, DuckCoinIcon, HeroGooseMascot } from './LobbyMascots';

interface DuckShopViewProps {
  progress: PlayerProgress;
  characterId?: OtterCharacterId | '';
  onBack: () => void;
  onBuyItem: (
    itemId: string
  ) => {
    ok: boolean;
    reason?: 'not_found' | 'already_owned' | 'insufficient_coins' | 'max_stack' | 'locked';
    missingReqLabel?: string;
  };
  onToggleEquip: (itemId: string) => void;
  onToggleMute: () => void;
  onGoEarnXp: () => void;
}

const COSMETIC_ITEMS_COUNT = DUCK_SHOP_ITEMS.filter((i) => !i.consumable).length;

export const DuckShopView: React.FC<DuckShopViewProps> = ({
  progress,
  characterId,
  onBack,
  onBuyItem,
  onToggleEquip,
  onToggleMute,
  onGoEarnXp,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | DuckShopCategory>('all');
  const [activeRarity, setActiveRarity] = useState<'all' | ShopItemRarity>('all');
  const [previewOverrides, setPreviewOverrides] = useState<EquippedCosmetics>({});
  const [previewItemName, setPreviewItemName] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'info' | 'warning';
    text: string;
  } | null>(null);

  const duckCoins = progress.duckCoins ?? 0;
  const xpRemainder = progress.xpCoinRemainder ?? 0;
  const ownedSet = useMemo(() => new Set(progress.ownedItemIds ?? []), [progress.ownedItemIds]);
  const equipped = progress.equippedCosmetics ?? {};
  const boosts = progress.activeBoosts ?? {
    xpBoostSessions: 0,
    extraHeartSessions: 0,
    missionBonusClaims: 0,
  };
  const streakFreezeCount = progress.itemCounts?.item_streak_freeze ?? 0;
  const rank = getCareerRank(progress.xp, progress.unlockedLevels);

  const effectiveCosmetics: EquippedCosmetics = useMemo(
    () => ({
      hatId: previewOverrides.hatId ?? equipped.hatId,
      neckId: previewOverrides.neckId ?? equipped.neckId,
      titleId: previewOverrides.titleId ?? equipped.titleId,
      frameId: previewOverrides.frameId ?? equipped.frameId,
    }),
    [equipped, previewOverrides]
  );

  const hasPreview = Boolean(
    previewOverrides.hatId ||
      previewOverrides.neckId ||
      previewOverrides.titleId ||
      previewOverrides.frameId
  );

  const effectiveTitleLabel =
    getEquippedTitleLabel(effectiveCosmetics.titleId) ?? rank.titleVi;
  const effectiveFrameClass = getFrameStyleClasses(effectiveCosmetics.frameId);

  const filteredItems = useMemo(() => {
    const list = DUCK_SHOP_ITEMS.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (activeRarity !== 'all' && item.rarity !== activeRarity) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      const rarityDiff =
        SHOP_RARITY_ORDER.indexOf(a.rarity) - SHOP_RARITY_ORDER.indexOf(b.rarity);
      if (rarityDiff !== 0) return rarityDiff;
      return a.price - b.price;
    });
  }, [activeCategory, activeRarity]);

  const ownedCosmeticsCount = useMemo(
    () => DUCK_SHOP_ITEMS.filter((i) => !i.consumable && ownedSet.has(i.id)).length,
    [ownedSet]
  );

  const unlockedCatalogCount = useMemo(
    () => DUCK_SHOP_ITEMS.filter((item) => evaluateShopItemUnlock(progress, item).unlocked).length,
    [progress]
  );

  const getConsumableStack = (itemId: string): number => {
    if (itemId === 'item_xp_boost') return boosts.xpBoostSessions;
    if (itemId === 'item_extra_hearts') return boosts.extraHeartSessions;
    if (itemId === 'item_mission_bonus') return boosts.missionBonusClaims;
    return progress.itemCounts?.[itemId] ?? 0;
  };

  const getConsumableUnitLabel = (itemId: string): string => {
    if (itemId === 'item_streak_freeze') return 'khiên';
    return 'lượt';
  };

  const isItemEquipped = (item: DuckShopItem): boolean => {
    if (!item.slot) return false;
    if (item.slot === 'hat') return equipped.hatId === item.id;
    if (item.slot === 'neck') return equipped.neckId === item.id;
    if (item.slot === 'title') return equipped.titleId === item.id;
    if (item.slot === 'frame') return equipped.frameId === item.id;
    return false;
  };

  const isItemPreviewed = (item: DuckShopItem): boolean => {
    if (!item.slot) return false;
    if (item.slot === 'hat') return previewOverrides.hatId === item.id;
    if (item.slot === 'neck') return previewOverrides.neckId === item.id;
    if (item.slot === 'title') return previewOverrides.titleId === item.id;
    if (item.slot === 'frame') return previewOverrides.frameId === item.id;
    return false;
  };

  const handleTogglePreview = (item: DuckShopItem) => {
    if (!item.slot) return;
    audioEngine.playTap();

    const currentlyPreviewing = isItemPreviewed(item);
    if (currentlyPreviewing) {
      setPreviewOverrides((prev) => {
        const next = { ...prev };
        if (item.slot === 'hat') delete next.hatId;
        else if (item.slot === 'neck') delete next.neckId;
        else if (item.slot === 'title') delete next.titleId;
        else if (item.slot === 'frame') delete next.frameId;
        return next;
      });
      setPreviewItemName(null);
      return;
    }

    setPreviewOverrides((prev) => ({
      ...prev,
      ...(item.slot === 'hat' ? { hatId: item.id } : {}),
      ...(item.slot === 'neck' ? { neckId: item.id } : {}),
      ...(item.slot === 'title' ? { titleId: item.id } : {}),
      ...(item.slot === 'frame' ? { frameId: item.id } : {}),
    }));
    setPreviewItemName(item.nameVi);
  };

  const handleResetPreview = () => {
    audioEngine.playTap();
    setPreviewOverrides({});
    setPreviewItemName(null);
  };

  const handlePurchase = (item: DuckShopItem) => {
    const res = onBuyItem(item.id);
    if (res.ok) {
      if (!item.consumable) {
        setPreviewOverrides({});
        setPreviewItemName(null);
      }
      setFeedback({
        tone: 'success',
        text: item.consumable
          ? `Đã mua thành công "${item.nameVi}" (Hạng ${item.rarity})! Hiệu ứng đã sẵn sàng áp dụng.`
          : `Đã sở hữu và trang bị "${item.nameVi}" (Hạng ${item.rarity}) cho Rái cá Công sở!`,
      });
      return;
    }

    audioEngine.playWrong();
    if (res.reason === 'locked') {
      setFeedback({
        tone: 'warning',
        text: `Chưa đủ điều kiện mở khóa "${item.nameVi}": ${res.missingReqLabel ?? item.unlockReq?.labelVi ?? 'Hãy hoàn thành thêm nhiệm vụ học tập.'}`,
      });
    } else if (res.reason === 'insufficient_coins') {
      const missing = Math.max(1, item.price - duckCoins);
      setFeedback({
        tone: 'warning',
        text: `Bạn cần thêm ${missing.toLocaleString('vi-VN')} Xu Rái cá (tương đương ${(
          missing * XP_PER_DUCK_COIN
        ).toLocaleString('vi-VN')} XP) để mua "${item.nameVi}".`,
      });
    } else if (res.reason === 'max_stack') {
      setFeedback({
        tone: 'info',
        text: `Bạn đã tích trữ tối đa "${item.nameVi}". Hãy dùng bớt trong lúc học nhé!`,
      });
    } else if (res.reason === 'already_owned') {
      setFeedback({
        tone: 'info',
        text: `Bạn đã sở hữu "${item.nameVi}". Nhấn nút Trang bị để sử dụng.`,
      });
    }
  };

  const handleEquip = (item: DuckShopItem) => {
    audioEngine.playTap();
    const wasEquipped = isItemEquipped(item);
    onToggleEquip(item.id);
    setPreviewOverrides({});
    setPreviewItemName(null);
    setFeedback({
      tone: 'info',
      text: wasEquipped
        ? `Đã tháo "${item.nameVi}".`
        : `Đã trang bị "${item.nameVi}"!`,
    });
  };

  const renderItemVisual = (item: DuckShopItem, locked: boolean) => {
    if (item.category === 'accessory') {
      const previewEq: EquippedCosmetics =
        item.slot === 'hat' ? { hatId: item.id } : { neckId: item.id };
      return (
        <div
          className={`w-16 h-16 rounded-2xl bg-[#EEF2FF] border-2 border-[#181424] flex items-center justify-center overflow-hidden shrink-0 relative ${
            locked ? 'opacity-85' : ''
          }`}
        >
          <HeroGooseMascot
            className="w-14 h-14 translate-y-1"
            equipped={previewEq}
            characterId={characterId}
          />
        </div>
      );
    }

    if (item.category === 'frame') {
      return (
        <div className="w-16 h-16 rounded-2xl bg-[#3E3678] border-2 border-[#181424] flex items-center justify-center shrink-0">
          <div
            className={`px-2.5 py-1.5 rounded-xl border-2 border-[#181424] font-extrabold text-xs font-mono-num shadow-[0_2px_0_#181424] ${getFrameStyleClasses(
              item.id
            )}`}
          >
            Lv.{rank.tierNum}
          </div>
        </div>
      );
    }

    if (item.category === 'title') {
      return (
        <div
          className={`w-16 h-16 rounded-2xl border-2 border-[#181424] flex flex-col items-center justify-center shrink-0 ${item.badgeColor}`}
        >
          <Award className="w-7 h-7 stroke-[2.5]" />
          <span className="text-[9px] font-black uppercase tracking-wider mt-0.5">
            {item.rarity}
          </span>
        </div>
      );
    }

    // Consumable learning boosters
    return (
      <div
        className={`w-16 h-16 rounded-2xl border-2 border-[#181424] flex items-center justify-center shrink-0 ${item.badgeColor}`}
      >
        {item.id === 'item_xp_boost' && <Coffee className="w-8 h-8 stroke-[2.4]" />}
        {item.id === 'item_streak_freeze' && <Shield className="w-8 h-8 stroke-[2.4]" />}
        {item.id === 'item_extra_hearts' && <Heart className="w-8 h-8 stroke-[2.4] fill-current" />}
        {item.id === 'item_mission_bonus' && <Ticket className="w-8 h-8 stroke-[2.4]" />}
      </div>
    );
  };

  const coinProgressPercent = Math.min(100, Math.round((xpRemainder / XP_PER_DUCK_COIN) * 100));

  return (
    <div className="min-h-screen bg-[#ECE9F6] text-[#181424] pb-14">
      {/* Sticky Royal Indigo HUD Header */}
      <header className="sticky top-0 z-30 bg-[#4D468E] text-white border-b-[3px] border-[#181424] shadow-[0_4px_0_rgba(24,20,36,0.22)]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.playTap();
                onBack();
              }}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-[#3E3678] hover:bg-[#312A63] border-2 border-[#181424] text-sm font-extrabold transition cursor-pointer shadow-[0_3px_0_#181424] active:translate-y-0.5"
            >
              <CartoonArrowIcon direction="left" className="w-5 h-5" />
              <span className="hidden sm:inline">Quay lại</span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#FFCA58] shrink-0" />
                <h1 className="font-display font-black text-lg sm:text-xl tracking-tight truncate">
                  Cửa Hàng Rái Cá Công Sở
                </h1>
              </div>
              <p className="text-xs text-[#D7D2F5] truncate hidden sm:block">
                Chinh phục cấp độ &amp; nhiệm vụ để mở khóa vật phẩm từ Hạng D đến Hạng SSS
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Live Otter-Coin Wallet */}
            <div
              className="inline-flex items-center gap-2 min-h-[42px] px-3.5 py-1.5 rounded-xl bg-[#2E2759] border-2 border-[#181424] shadow-[0_3px_0_#181424]"
              title={`Số dư hiện tại: ${duckCoins.toLocaleString('vi-VN')} Xu Rái cá (${XP_PER_DUCK_COIN} XP = 1 Xu Rái cá)`}
            >
              <DuckCoinIcon className="w-6 h-6" />
              <div className="leading-tight">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#FFCA58]">
                  Xu Rái cá
                </div>
                <div className="font-mono-num font-black text-base text-white">
                  {duckCoins.toLocaleString('vi-VN')}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={progress.soundMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="w-11 h-11 rounded-xl bg-[#3E3678] hover:bg-[#312A63] border-2 border-[#181424] flex items-center justify-center transition cursor-pointer shadow-[0_3px_0_#181424] active:translate-y-0.5"
            >
              {progress.soundMuted ? (
                <VolumeX className="w-5 h-5 text-[#FF9BB3]" />
              ) : (
                <Volume2 className="w-5 h-5 text-[#52E09A]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Mascot Fitting Room + XP-to-Coin Economy Card */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            {/* Live Fitting Room Card */}
            <section className="rounded-3xl bg-[#F9F7F0] border-[3px] border-[#181424] shadow-[0_6px_0_#181424] overflow-hidden">
              <div className="px-5 py-3.5 bg-[#3E3678] text-white border-b-[2.5px] border-[#181424] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FFCA58]" />
                  <h2 className="font-extrabold text-sm uppercase tracking-wider">
                    Phòng Thử Đồ Rái Cá
                  </h2>
                </div>
                <span className="font-mono-num text-xs font-extrabold text-[#D7D2F5]">
                  {ownedCosmeticsCount}/{COSMETIC_ITEMS_COUNT} sưu tập
                </span>
              </div>

              {/* Mascot Spotlight Stage */}
              <div className="relative px-5 pt-6 pb-5 bg-gradient-to-b from-[#5E56A6] via-[#756DC4] to-[#E6E2F6] flex flex-col items-center">
                {hasPreview && (
                  <div className="w-full mb-3 px-3 py-2 rounded-xl bg-[#181424]/85 text-white flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="truncate">Đang thử: {previewItemName}</span>
                    <button
                      type="button"
                      onClick={handleResetPreview}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FFCA58] text-[#181424] font-extrabold shrink-0 cursor-pointer hover:bg-[#FFE380]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Đặt lại
                    </button>
                  </div>
                )}

                <div className="relative flex flex-col items-center">
                  <div className="w-44 h-44 rounded-full bg-white/85 border-[3px] border-[#181424] shadow-[0_5px_0_#181424] flex items-center justify-center overflow-visible">
                    <HeroGooseMascot
                      className="w-40 h-40 translate-y-1"
                      equipped={effectiveCosmetics}
                      characterId={characterId}
                    />
                  </div>

                  {/* Equipped Level Frame + Title Preview */}
                  <div className="-mt-4 z-10 flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-xl border-2 border-[#181424] font-mono-num font-black text-xs shadow-[0_3px_0_#181424] ${effectiveFrameClass}`}
                    >
                      Lv.{rank.tierNum}
                    </span>
                    <span className="px-3 py-1 rounded-xl bg-white border-2 border-[#181424] font-extrabold text-xs text-[#181424] shadow-[0_3px_0_#181424]">
                      {effectiveTitleLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Current Equipped Slots Summary */}
              <div className="px-5 py-4 bg-[#F9F7F0] border-t-2 border-[#181424]/15 grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-white border-2 border-[#181424]/15">
                  <div className="text-[11px] font-bold text-[#615C7A]">Đội đầu</div>
                  <div className="font-extrabold text-[#181424] truncate mt-0.5">
                    {DUCK_SHOP_ITEMS.find((i) => i.id === equipped.hatId)?.nameVi ?? 'Mặc định'}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white border-2 border-[#181424]/15">
                  <div className="text-[11px] font-bold text-[#615C7A]">Phụ kiện cổ</div>
                  <div className="font-extrabold text-[#181424] truncate mt-0.5">
                    {DUCK_SHOP_ITEMS.find((i) => i.id === equipped.neckId)?.nameVi ?? 'Cà vạt xanh'}
                  </div>
                </div>
              </div>
            </section>

            {/* XP -> Otter-Coin Conversion & Progression Summary Card */}
            <section className="rounded-3xl bg-[#F9F7F0] border-[3px] border-[#181424] shadow-[0_6px_0_#181424] p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-extrabold text-base text-[#181424]">
                    Quy đổi EXP → Xu Rái cá
                  </h2>
                  <p className="text-xs text-[#595374] mt-0.5 leading-relaxed">
                    Mỗi <strong className="text-[#181424]">{XP_PER_DUCK_COIN} XP</strong> kiếm từ
                    bài học, mini-game, Shadowing và nhiệm vụ tự động quy đổi thành{' '}
                    <strong className="text-[#B45309]">1 Xu Rái cá</strong>.
                  </p>
                </div>
                <DuckCoinIcon className="w-9 h-9 shrink-0" />
              </div>

              {/* Next Coin Progress Meter */}
              <div className="p-3.5 rounded-2xl bg-white border-2 border-[#181424]/15 space-y-2">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="text-[#4D468E]">Tiến độ tới Xu Rái cá kế tiếp</span>
                  <span className="font-mono-num text-[#181424]">
                    {xpRemainder}/{XP_PER_DUCK_COIN} XP
                  </span>
                </div>
                <div className="h-3 rounded-full bg-[#ECE9F6] border border-[#181424]/25 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#FFCA58] to-[#F59E0B] transition-all duration-300"
                    style={{ width: `${coinProgressPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-bold text-[#615C7A]">
                  <span>Mở khóa trong shop</span>
                  <span className="font-mono-num text-[#181424]">
                    {unlockedCatalogCount}/{DUCK_SHOP_ITEMS.length} món · Lv.{rank.tierNum} ({rank.requiredLevel})
                  </span>
                </div>
              </div>

              {/* Active Boost Inventory */}
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#4D468E] mb-2">
                  Túi Hỗ Trợ Đang Sẵn Sàng
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-white border-2 border-[#181424]/15 flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[#FFCA58] border border-[#181424] flex items-center justify-center shrink-0">
                      <Zap className="w-4 h-4 text-[#181424]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#615C7A] truncate">x2 XP & Coin</div>
                      <div className="font-mono-num font-black text-sm text-[#181424]">
                        {boosts.xpBoostSessions} lượt
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border-2 border-[#181424]/15 flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[#85D7FF] border border-[#181424] flex items-center justify-center shrink-0">
                      <Shield className="w-4 h-4 text-[#112638]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#615C7A] truncate">Khiên chuỗi</div>
                      <div className="font-mono-num font-black text-sm text-[#181424]">
                        {streakFreezeCount} cái
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border-2 border-[#181424]/15 flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[#FF758F] border border-[#181424] flex items-center justify-center shrink-0">
                      <Heart className="w-4 h-4 text-[#3A0C18] fill-current" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#615C7A] truncate">+2 Tim (5 Tim)</div>
                      <div className="font-mono-num font-black text-sm text-[#181424]">
                        {boosts.extraHeartSessions} lượt
                      </div>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border-2 border-[#181424]/15 flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[#52E09A] border border-[#181424] flex items-center justify-center shrink-0">
                      <Ticket className="w-4 h-4 text-[#0E2419]" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#615C7A] truncate">Thẻ Nhiệm vụ</div>
                      <div className="font-mono-num font-black text-sm text-[#181424]">
                        {boosts.missionBonusClaims} lượt
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playTap();
                  onGoEarnXp();
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#4D468E] hover:bg-[#3E3678] text-white font-extrabold text-sm border-2 border-[#181424] shadow-[0_3px_0_#181424] active:translate-y-0.5 transition cursor-pointer"
              >
                Học &amp; Làm Nhiệm Vụ Kiếm Thêm Coin
              </button>
            </section>
          </aside>

          {/* RIGHT COLUMN: Boutique Banner + Category + Rarity Tier Filter + Catalog Grid */}
          <section className="lg:col-span-8 space-y-4">
            {/* Cozy Otter Boutique Welcome Strip */}
            <div className="rounded-3xl bg-[#F9F7F0] border-[2.5px] border-[#181424] shadow-[0_4px_0_#181424] p-3 sm:p-3.5 flex flex-col sm:flex-row items-center gap-3.5">
              <div className="w-full sm:w-40 aspect-[4/3] sm:h-24 rounded-2xl overflow-hidden border-2 border-[#181424] shrink-0 bg-[#FFF7E8]">
                <img
                  src="/src/assets/images/otter_boutique_shop_1797083421012.jpg"
                  alt="Tiệm phụ kiện Rái cá Công sở"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0 text-center sm:text-left">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
                  Tiệm Rái Cá Công Sở · Bộ sưu tập D → SSS
                </div>
                <h2 className="font-display font-black text-base sm:text-lg text-[#181424] mt-0.5">
                  Tùy biến phong cách cho chú Rái cá đồng hành
                </h2>
                <p className="text-xs text-[#554F73] mt-1 leading-relaxed">
                  Bấm <strong>Thử</strong> để xem trước phụ kiện ngay tại Phòng Thử Đồ Rái Cá hoặc tích Xu đổi vật phẩm hỗ trợ tăng tốc học tập.
                </p>
              </div>
            </div>

            {/* Segmented Category Filter Bar */}
            <div
              role="tablist"
              aria-label="Danh mục vật phẩm"
              className="p-1.5 rounded-2xl bg-[#F9F7F0] border-[2.5px] border-[#181424] shadow-[0_4px_0_#181424] flex flex-wrap gap-1.5"
            >
              {DUCK_SHOP_CATEGORIES.map((cat) => {
                const count =
                  cat.id === 'all'
                    ? DUCK_SHOP_ITEMS.length
                    : DUCK_SHOP_ITEMS.filter((i) => i.category === cat.id).length;
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      setActiveCategory(cat.id);
                    }}
                    className={`flex-1 min-w-[92px] min-h-[42px] px-3 py-2 rounded-xl font-extrabold text-xs sm:text-sm transition cursor-pointer flex items-center justify-center gap-1.5 ${
                      active
                        ? 'bg-[#4D468E] text-white border-2 border-[#181424] shadow-[0_2px_0_#181424]'
                        : 'text-[#443E63] hover:bg-[#ECE9F6] border-2 border-transparent'
                    }`}
                  >
                    <span>{cat.shortVi}</span>
                    <span
                      className={`font-mono-num text-[11px] px-1.5 py-0.5 rounded-md ${
                        active ? 'bg-white/20 text-white' : 'bg-[#E5E0F5] text-[#4D468E]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Rarity Tier Filter Strip (D -> SSS) */}
            <div className="p-2 rounded-2xl bg-[#F9F7F0] border-[2.5px] border-[#181424] shadow-[0_4px_0_#181424] flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playTap();
                  setActiveRarity('all');
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold transition cursor-pointer ${
                  activeRarity === 'all'
                    ? 'bg-[#181424] text-white border-[#181424]'
                    : 'bg-white text-[#443E63] border-[#181424]/20 hover:bg-[#ECE9F6]'
                }`}
              >
                Tất cả hạng
              </button>

              {SHOP_RARITY_ORDER.map((rarity) => {
                const meta = SHOP_RARITY_META[rarity];
                const tierCount = DUCK_SHOP_ITEMS.filter(
                  (i) =>
                    i.rarity === rarity &&
                    (activeCategory === 'all' || i.category === activeCategory)
                ).length;
                const active = activeRarity === rarity;
                return (
                  <button
                    key={rarity}
                    type="button"
                    onClick={() => {
                      audioEngine.playTap();
                      setActiveRarity(rarity);
                    }}
                    title={meta.titleVi}
                    className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border-2 text-xs font-mono-num font-black transition cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? `${meta.badgeClass} shadow-[0_2px_0_#181424] ring-2 ring-[#4D468E]`
                        : `${meta.badgeClass} opacity-80 hover:opacity-100`
                    }`}
                  >
                    <span>{rarity}</span>
                    <span className="text-[10px] font-bold opacity-80">({tierCount})</span>
                  </button>
                );
              })}
            </div>

            {/* Inline Feedback Alert */}
            {feedback && (
              <div
                role="status"
                className={`px-4 py-3 rounded-2xl border-2 border-[#181424] font-bold text-sm flex items-center justify-between gap-3 shadow-[0_3px_0_#181424] ${
                  feedback.tone === 'success'
                    ? 'bg-[#D7FCE7] text-[#0E2419]'
                    : feedback.tone === 'warning'
                    ? 'bg-[#FFF3CC] text-[#3B2600]'
                    : 'bg-[#E6E2F6] text-[#181424]'
                }`}
              >
                <span>{feedback.text}</span>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  className="text-xs font-extrabold underline shrink-0 cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            )}

            {/* Catalog Grid */}
            {filteredItems.length === 0 ? (
              <div className="rounded-3xl bg-[#F9F7F0] border-[2.5px] border-[#181424] p-8 text-center space-y-2">
                <p className="font-extrabold text-base text-[#181424]">
                  Không có vật phẩm thuộc hạng {activeRarity} trong danh mục này.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveRarity('all')}
                  className="px-4 py-2 rounded-xl bg-[#4D468E] text-white text-xs font-extrabold border-2 border-[#181424] cursor-pointer"
                >
                  Xem tất cả hạng (D → SSS)
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredItems.map((item) => {
                  const rarityMeta = SHOP_RARITY_META[item.rarity];
                  const unlockEval = evaluateShopItemUnlock(progress, item);
                  const isLocked = !unlockEval.unlocked;
                  const isOwned = !item.consumable && ownedSet.has(item.id);
                  const equippedNow = isItemEquipped(item);
                  const previewedNow = isItemPreviewed(item);
                  const stackCount = item.consumable ? getConsumableStack(item.id) : 0;
                  const isMaxed = Boolean(
                    item.consumable && item.maxStack && stackCount >= item.maxStack
                  );
                  const canAfford = duckCoins >= item.price;
                  const missingCoins = Math.max(0, item.price - duckCoins);

                  return (
                    <article
                      key={item.id}
                      className={`rounded-3xl bg-[#F9F7F0] border-[2.5px] p-4 flex flex-col justify-between gap-3.5 transition ${
                        equippedNow
                          ? 'border-[#10B981] shadow-[0_5px_0_#10B981]'
                          : previewedNow
                          ? 'border-[#4D468E] shadow-[0_5px_0_#4D468E]'
                          : `${rarityMeta.cardBorderClass} shadow-[0_5px_0_#181424]`
                      }`}
                    >
                      <div className="space-y-3">
                        {/* Top Rarity & Price Strip */}
                        <div
                          className={`-mx-1 -mt-1 px-3 py-1.5 rounded-2xl border-2 border-[#181424]/15 ${rarityMeta.headerBgClass} flex items-center justify-between gap-2`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`px-2 py-0.5 rounded-lg border-[1.8px] text-[11px] font-mono-num font-black shrink-0 ${rarityMeta.badgeClass}`}
                            >
                              Hạng {item.rarity}
                            </span>
                            <span className="text-[11px] font-bold text-[#3D3759] truncate">
                              {rarityMeta.titleVi}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 font-mono-num text-xs font-black text-[#92400E] shrink-0">
                            <DuckCoinIcon className="w-3.5 h-3.5" />
                            {item.price.toLocaleString('vi-VN')}
                          </span>
                        </div>

                        <div className="flex items-start gap-3.5">
                          {renderItemVisual(item, isLocked)}
                          <div className="min-w-0 flex-1">
                            <h3 className="font-extrabold text-base text-[#181424] leading-snug">
                              {item.nameVi}
                            </h3>
                            <p className="text-xs font-bold text-[#4D468E] mt-0.5">
                              {item.taglineVi}
                            </p>

                            {/* Ownership / Stock Status Line */}
                            <div className="mt-1.5 flex items-center gap-2 text-xs font-extrabold">
                              {item.consumable ? (
                                <span className="font-mono-num text-[#3E3678]">
                                  Hiện có: {stackCount} {getConsumableUnitLabel(item.id)}
                                  {item.maxStack ? ` / ${item.maxStack}` : ''}
                                </span>
                              ) : equippedNow ? (
                                <span className="inline-flex items-center gap-1 text-[#059669]">
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  Đang trang bị
                                </span>
                              ) : isOwned ? (
                                <span className="text-[#4D468E]">Đã sở hữu trong tủ đồ</span>
                              ) : isLocked ? (
                                <span className="inline-flex items-center gap-1 text-[#B91C1C]">
                                  <Lock className="w-3.5 h-3.5 shrink-0" />
                                  Chưa mở khóa điều kiện
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[#047857]">
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                  Đã đủ điều kiện mua
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-[#504A69] leading-relaxed">
                          {item.descriptionVi}
                        </p>

                        {/* Progression Unlock Requirements Box */}
                        {item.unlockReq && (
                          <div
                            className={`rounded-xl border px-3 py-2 text-xs space-y-1.5 ${
                              isLocked
                                ? 'bg-[#FFF5F5] border-[#FCA5A5] text-[#7F1D1D]'
                                : 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46]'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-extrabold">
                              {isLocked ? (
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <Check className="w-3.5 h-3.5 shrink-0 stroke-[3]" />
                              )}
                              <span>
                                {isLocked ? 'Yêu cầu mở khóa: ' : 'Đã đạt điều kiện: '}
                                {item.unlockReq.labelVi}
                              </span>
                            </div>

                            {unlockEval.progressChecks.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {unlockEval.progressChecks.map((chk, cIdx) => (
                                  <span
                                    key={cIdx}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono-num text-[11px] font-bold ${
                                      chk.met
                                        ? 'bg-white/90 border-[#34D399] text-[#065F46]'
                                        : 'bg-white/90 border-[#FDA4AF] text-[#9F1239]'
                                    }`}
                                  >
                                    {chk.met ? (
                                      <Check className="w-3 h-3 stroke-[3]" />
                                    ) : (
                                      <Lock className="w-3 h-3" />
                                    )}
                                    <span>{chk.labelVi}</span>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Action Footer */}
                      <div className="flex items-center gap-2 pt-2 border-t border-[#181424]/10">
                        {!item.consumable && !isOwned && (
                          <button
                            type="button"
                            onClick={() => handleTogglePreview(item)}
                            className={`min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#181424] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                              previewedNow
                                ? 'bg-[#4D468E] text-white'
                                : 'bg-white hover:bg-[#ECE9F6] text-[#181424]'
                            }`}
                          >
                            <Eye className="w-4 h-4" />
                            <span>{previewedNow ? 'Đang thử' : 'Thử'}</span>
                          </button>
                        )}

                        {isOwned ? (
                          <button
                            type="button"
                            onClick={() => handleEquip(item)}
                            className={`flex-1 min-h-[42px] px-4 py-2 rounded-xl border-2 border-[#181424] font-extrabold text-xs sm:text-sm transition cursor-pointer shadow-[0_3px_0_#181424] active:translate-y-0.5 ${
                              equippedNow
                                ? 'bg-white hover:bg-[#FFE4E6] text-[#181424]'
                                : 'bg-[#52E09A] hover:bg-[#3FD088] text-[#0E2419]'
                            }`}
                          >
                            {equippedNow ? 'Đang dùng · Nhấn để tháo' : 'Trang bị ngay'}
                          </button>
                        ) : isLocked ? (
                          <button
                            type="button"
                            onClick={() => handlePurchase(item)}
                            className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#EFEBF7] hover:bg-[#E5DFF3] text-[#4C456E] border-2 border-[#181424]/40 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                          >
                            <Lock className="w-4 h-4 shrink-0" />
                            <span>Chưa đủ điều kiện mở khóa</span>
                          </button>
                        ) : isMaxed ? (
                          <button
                            type="button"
                            disabled
                            className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#E2DFEE] text-[#6B6585] border-2 border-[#181424]/30 font-extrabold text-xs sm:text-sm cursor-not-allowed"
                          >
                            Đã đạt giới hạn tích trữ
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => handlePurchase(item)}
                            className={`flex-1 min-h-[42px] px-4 py-2 rounded-xl border-2 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition ${
                              canAfford
                                ? 'bg-[#FFCA58] hover:bg-[#FFD87A] text-[#181424] border-[#181424] shadow-[0_3px_0_#181424] active:translate-y-0.5 cursor-pointer'
                                : 'bg-[#E6E3F1] text-[#6E6887] border-[#181424]/25 cursor-not-allowed'
                            }`}
                          >
                            <DuckCoinIcon className="w-4 h-4" />
                            {canAfford ? (
                              <span>
                                {item.consumable && stackCount > 0 ? 'Mua thêm' : 'Mua ngay'} ·{' '}
                                <span className="font-mono-num">
                                  {item.price.toLocaleString('vi-VN')}
                                </span>
                              </span>
                            ) : (
                              <span>
                                Thiếu{' '}
                                <span className="font-mono-num">
                                  {missingCoins.toLocaleString('vi-VN')}
                                </span>{' '}
                                coin
                              </span>
                            )}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};
