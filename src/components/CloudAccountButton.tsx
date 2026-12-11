import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Cloud,
  CloudCheck,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { CloudSyncStatus } from '../utils/cloudProgress';
import { audioEngine } from '../utils/audioEngine';

export interface CloudAccountViewModel {
  uid: string;
  displayName: string;
  photoUrl: string;
  email: string;
  syncStatus: CloudSyncStatus;
  errorMessage?: string;
}

interface CloudAccountButtonProps {
  account: CloudAccountViewModel | null;
  authReady: boolean;
  isSigningIn: boolean;
  isDark?: boolean;
  compact?: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncNow?: () => void;
}

export const CloudAccountButton: React.FC<CloudAccountButtonProps> = ({
  account,
  authReady,
  isSigningIn,
  isDark = false,
  compact = false,
  onSignIn,
  onSignOut,
  onSyncNow,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const btnSurface = isDark
    ? 'bg-[#292B48] border-[#4E517A] text-[#F2EFFA] shadow-[0_3px_0_#0D0C18] hover:bg-[#323557]'
    : 'bg-[#F6F1E5] border-[#181424] text-[#181424] shadow-[0_3px_0_#181424] hover:bg-white';

  if (!authReady) {
    return (
      <div
        className={`min-h-[40px] px-3 rounded-xl border-[2.5px] flex items-center gap-1.5 text-xs font-bold opacity-80 ${btnSurface}`}
      >
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        <span className="hidden sm:inline">Đang kiểm tra...</span>
      </div>
    );
  }

  if (!account) {
    return (
      <button
        type="button"
        disabled={isSigningIn}
        onClick={() => {
          audioEngine.playTap();
          onSignIn();
        }}
        title="Đăng nhập Google để lưu và đồng bộ tiến độ học tập"
        className={`btn-game-3d min-h-[40px] px-2.5 sm:px-3 rounded-xl border-[2.5px] flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-65 ${btnSurface}`}
      >
        {isSigningIn ? (
          <Loader2 className="w-4 h-4 animate-spin text-[#178A52] dark:text-[#52E09A]" />
        ) : (
          <LogIn className="w-4 h-4 text-[#178A52] dark:text-[#52E09A]" />
        )}
        <span className={compact ? 'hidden sm:inline' : ''}>
          {isSigningIn ? 'Đang đăng nhập...' : 'Lưu Cloud'}
        </span>
      </button>
    );
  }

  const firstName = account.displayName.split(' ')[0] || account.displayName;
  const initial = (account.displayName || 'U').charAt(0).toUpperCase();

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          audioEngine.playTap();
          setMenuOpen((v) => !v);
        }}
        aria-expanded={menuOpen}
        aria-label="Tài khoản lưu trữ đám mây"
        className={`btn-game-3d min-h-[40px] px-2 sm:px-2.5 rounded-xl border-[2.5px] flex items-center gap-2 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${btnSurface}`}
      >
        {account.photoUrl ? (
          <img
            src={account.photoUrl}
            alt={account.displayName}
            referrerPolicy="no-referrer"
            className="w-6 h-6 rounded-full border border-[#181424] object-cover shrink-0"
          />
        ) : (
          <span className="w-6 h-6 rounded-full bg-[#52E09A] text-[#0E2419] border border-[#181424] flex items-center justify-center text-[11px] font-bold shrink-0">
            {initial}
          </span>
        )}

        <span className="hidden sm:inline max-w-[96px] truncate">{firstName}</span>

        {account.syncStatus === 'syncing' ? (
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#FFCA58] shrink-0" />
        ) : account.syncStatus === 'error' ? (
          <AlertCircle className="w-3.5 h-3.5 text-[#D94E67] shrink-0" />
        ) : (
          <CloudCheck className="w-3.5 h-3.5 text-[#178A52] dark:text-[#52E09A] shrink-0" />
        )}
      </button>

      {menuOpen && (
        <div
          className={`absolute right-0 mt-2 w-64 rounded-2xl border-[3px] p-3.5 z-50 space-y-3 ${
            isDark
              ? 'bg-[#292B48] border-[#4E517A] text-[#F2EFFA] shadow-[0_8px_0_#0D0C18]'
              : 'bg-white border-[#181424] text-[#181424] shadow-[0_8px_0_#181424]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {account.photoUrl ? (
              <img
                src={account.photoUrl}
                alt={account.displayName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full border-2 border-[#181424] object-cover shrink-0"
              />
            ) : (
              <span className="w-9 h-9 rounded-full bg-[#52E09A] text-[#0E2419] border-2 border-[#181424] flex items-center justify-center text-sm font-bold shrink-0">
                {initial}
              </span>
            )}
            <div className="min-w-0">
              <div className="font-cartoon text-sm font-bold truncate">
                {account.displayName}
              </div>
              {account.email && (
                <div
                  className={`text-[11px] truncate ${
                    isDark ? 'text-[#ACA6CF]' : 'text-[#554F73]'
                  }`}
                >
                  {account.email}
                </div>
              )}
            </div>
          </div>

          <div
            className={`rounded-xl px-2.5 py-2 text-[11px] font-semibold flex items-center gap-2 border ${
              account.syncStatus === 'error'
                ? 'bg-[#FCEBED] text-[#9E1C35] border-[#D94E67]/40 dark:bg-[#4E2331] dark:text-[#FDEAF0]'
                : isDark
                ? 'bg-[#22243E] text-[#D6D0F0] border-[#4E517A]'
                : 'bg-[#F6F1E5] text-[#322C4A] border-[#181424]/20'
            }`}
          >
            {account.syncStatus === 'syncing' ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                <span>Đang đồng bộ lên Firestore...</span>
              </>
            ) : account.syncStatus === 'error' ? (
              <>
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="leading-snug">
                  {account.errorMessage || 'Lỗi đồng bộ đám mây'}
                </span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#178A52] dark:text-[#52E09A] shrink-0" />
                <span>Tiến độ đã lưu trên cơ sở dữ liệu</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onSyncNow && (
              <button
                type="button"
                disabled={account.syncStatus === 'syncing'}
                onClick={() => {
                  audioEngine.playTap();
                  onSyncNow();
                }}
                className={`btn-game-3d flex-1 min-h-[36px] px-2.5 rounded-xl text-xs font-bold border-2 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                  isDark
                    ? 'bg-[#323557] border-[#4E517A] text-[#F2EFFA] hover:bg-[#3C3F66]'
                    : 'bg-[#EAE5F5] border-[#181424] text-[#181424] hover:bg-[#DDD6F0]'
                }`}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    account.syncStatus === 'syncing' ? 'animate-spin' : ''
                  }`}
                />
                <span>Đồng bộ</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                audioEngine.playTap();
                setMenuOpen(false);
                onSignOut();
              }}
              className="btn-game-3d min-h-[36px] px-3 rounded-xl text-xs font-bold bg-[#F8D3DA] hover:bg-[#F5BFC9] text-[#6B1525] border-2 border-[#181424] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
