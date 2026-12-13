import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Headphones,
  Lock,
  Mic,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LEVELS } from '../data/curriculum';
import { SHADOWING_DRILLS, ShadowingDrill } from '../data/shadowingScripts';
import { LevelId, PlayerProgress } from '../types/game';
import {
  audioEngine,
  createSpeechRecognition,
  createVoiceRecorder,
  evaluateSpokenResponse,
  SpeechEvalResult,
  TTS_VOICES,
  TtsVoiceName,
} from '../utils/audioEngine';
import { GAME_THEMES } from '../utils/gameTheme';
import { getHighestUnlockedLevel } from '../utils/progression';
import { CartoonArrowIcon } from './LobbyMascots';
import { JournalCornerVines, StorybookDividerTitle } from './StorybookOrnaments';

interface ShadowingStudioViewProps {
  progress: PlayerProgress;
  initialLevel?: LevelId;
  initialTopicId?: string;
  onBack: () => void;
  onToggleMute: () => void;
  onCompleteDrill: (drillId: string, scorePercent: number) => { xpEarned: number };
}

const SPEEDS: { value: number; label: string }[] = [
  { value: 0.75, label: '0.75x Chậm' },
  { value: 0.9, label: '0.9x Vừa' },
  { value: 1.0, label: '1.0x Chuẩn' },
];

export interface ShadowingWorkspaceProps {
  progress: PlayerProgress;
  selectedLevel: LevelId;
  initialTopicId?: string;
  onCompleteDrill: (drillId: string, scorePercent: number) => { xpEarned: number };
  onSelectLevel?: (level: LevelId) => void;
}

export const ShadowingWorkspace: React.FC<ShadowingWorkspaceProps> = ({
  progress,
  selectedLevel,
  initialTopicId,
  onCompleteDrill,
  onSelectLevel,
}) => {
  const activeThemeId = progress.theme === 'night_study' ? 'night_study' : 'game_lobby';
  const theme = GAME_THEMES[activeThemeId];
  const highestUnlocked = getHighestUnlockedLevel(progress.unlockedLevels);
  const isLevelUnlocked = progress.unlockedLevels.includes(selectedLevel);

  const levelDrills = useMemo(
    () => SHADOWING_DRILLS.filter((d) => d.levelId === selectedLevel),
    [selectedLevel]
  );

  const [selectedDrillId, setSelectedDrillId] = useState<string>(() => {
    if (initialTopicId) {
      const matched = SHADOWING_DRILLS.find(
        (d) =>
          d.topicId === initialTopicId &&
          d.levelId === selectedLevel
      );
      if (matched) return matched.id;
    }
    return levelDrills[0]?.id ?? SHADOWING_DRILLS[0].id;
  });

  const activeDrill: ShadowingDrill = useMemo(
    () =>
      levelDrills.find((d) => d.id === selectedDrillId) ??
      levelDrills[0] ??
      SHADOWING_DRILLS[0],
    [levelDrills, selectedDrillId]
  );

  const [voice, setVoice] = useState<TtsVoiceName>(() => audioEngine.getPreferredVoice());
  const [speed, setSpeed] = useState<number>(0.9);
  const [echoLoop, setEchoLoop] = useState<boolean>(false);
  const [showChunkGuide, setShowChunkGuide] = useState<boolean>(true);
  const [showVietnamese, setShowVietnamese] = useState<boolean>(true);
  const [simultaneousShadow, setSimultaneousShadow] = useState<boolean>(false);

  const [isPlayingModel, setIsPlayingModel] = useState(false);
  const [activeChunkIndex, setActiveChunkIndex] = useState<number | null>(null);
  const [playbackRatio, setPlaybackRatio] = useState<number>(0);

  const recController = useMemo(() => createSpeechRecognition(), []);
  const voiceRecorder = useMemo(() => createVoiceRecorder(), []);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [speechResult, setSpeechResult] = useState<SpeechEvalResult | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [isPlayingSelf, setIsPlayingSelf] = useState(false);
  const [micStatusMsg, setMicStatusMsg] = useState<string | null>(null);
  const [lastXpBanner, setLastXpBanner] = useState<number | null>(null);

  const loopTimerRef = useRef<number | null>(null);
  const echoLoopRef = useRef(echoLoop);
  echoLoopRef.current = echoLoop;
  const selfAudioRef = useRef<HTMLAudioElement | null>(null);
  const latestTranscriptRef = useRef('');

  const masteredIds = useMemo(
    () => new Set(progress.shadowedPhraseIds ?? []),
    [progress.shadowedPhraseIds]
  );

  const clearLoopTimer = useCallback(() => {
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
  }, []);

  const stopAllAudio = useCallback(() => {
    clearLoopTimer();
    audioEngine.stopSpeech();
    setIsPlayingModel(false);
    setActiveChunkIndex(null);
    setPlaybackRatio(0);
    if (selfAudioRef.current) {
      selfAudioRef.current.pause();
      selfAudioRef.current.currentTime = 0;
      selfAudioRef.current = null;
    }
    setIsPlayingSelf(false);
  }, [clearLoopTimer]);

  const resetPracticeState = useCallback(() => {
    stopAllAudio();
    recController.stop();
    voiceRecorder.cancel();
    setIsRecording(false);
    setRecordingSec(0);
    setLiveTranscript('');
    latestTranscriptRef.current = '';
    setSpeechResult(null);
    setMicStatusMsg(null);
    setLastXpBanner(null);
    setRecordedAudioUrl((prevUrl) => {
      if (prevUrl) URL.revokeObjectURL(prevUrl);
      return null;
    });
  }, [recController, stopAllAudio, voiceRecorder]);

  useEffect(() => {
    if (!isRecording) return;
    const timer = window.setInterval(() => {
      setRecordingSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    if (initialTopicId) {
      const matched = levelDrills.find((d) => d.topicId === initialTopicId);
      if (matched) {
        setSelectedDrillId(matched.id);
        return;
      }
    }
    if (!levelDrills.some((d) => d.id === selectedDrillId) && levelDrills[0]) {
      setSelectedDrillId(levelDrills[0].id);
    }
  }, [initialTopicId, levelDrills, selectedDrillId]);

  useEffect(() => {
    resetPracticeState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLevel]);

  useEffect(() => {
    audioEngine.prefetchEnglish(activeDrill.englishText, voice);
    return () => {
      stopAllAudio();
      recController.stop();
      voiceRecorder.cancel();
    };
  }, [activeDrill.englishText, voice, recController, stopAllAudio, voiceRecorder]);

  // Flatten all words for karaoke highlighting
  const scriptTokens = useMemo(() => {
    const tokens: {
      word: string;
      chunkIdx: number;
      isStress: boolean;
      globalIdx: number;
    }[] = [];
    let globalIdx = 0;
    activeDrill.chunks.forEach((chunk, chunkIdx) => {
      const stressSet = new Set(chunk.stressWords.map((w) => w.toLowerCase()));
      const words = chunk.text.split(/\s+/).filter(Boolean);
      words.forEach((word) => {
        tokens.push({
          word,
          chunkIdx,
          isStress: stressSet.has(word.toLowerCase()),
          globalIdx,
        });
        globalIdx += 1;
      });
    });
    return tokens;
  }, [activeDrill]);

  const activeWordIdx = useMemo(() => {
    if (!isPlayingModel || activeChunkIndex !== null || scriptTokens.length === 0) {
      return -1;
    }
    return Math.min(
      scriptTokens.length - 1,
      Math.floor(playbackRatio * scriptTokens.length)
    );
  }, [isPlayingModel, activeChunkIndex, playbackRatio, scriptTokens.length]);

  const playFullDrill = useCallback(
    (allowLoop: boolean = true) => {
      clearLoopTimer();
      setActiveChunkIndex(null);
      setPlaybackRatio(0);
      audioEngine.speakEnglish(
        activeDrill.englishText,
        speed,
        () => setIsPlayingModel(true),
        () => {
          setIsPlayingModel(false);
          setPlaybackRatio(0);
          if (allowLoop && echoLoopRef.current) {
            loopTimerRef.current = window.setTimeout(() => {
              if (echoLoopRef.current) {
                playFullDrill(true);
              }
            }, 1450);
          }
        },
        voice,
        (ratio) => setPlaybackRatio(ratio)
      );
    },
    [activeDrill.englishText, clearLoopTimer, speed, voice]
  );

  const playSingleChunk = (chunkText: string, chunkIdx: number) => {
    clearLoopTimer();
    setEchoLoop(false);
    setActiveChunkIndex(chunkIdx);
    setPlaybackRatio(0);
    audioEngine.speakEnglish(
      chunkText,
      speed,
      () => setIsPlayingModel(true),
      () => {
        setIsPlayingModel(false);
        setActiveChunkIndex(null);
      },
      voice
    );
  };

  const finalizeRecording = useCallback(
    async (transcriptText: string) => {
      setIsRecording(false);
      audioEngine.playMicStop();

      const recordedUrl = await voiceRecorder.stop();
      if (recordedUrl) {
        setRecordedAudioUrl((prevUrl) => {
          if (prevUrl) URL.revokeObjectURL(prevUrl);
          return recordedUrl;
        });
      }

      const cleanTranscript = transcriptText.trim();
      if (cleanTranscript) {
        const evalRes = evaluateSpokenResponse(activeDrill.englishText, cleanTranscript);
        setSpeechResult(evalRes);
        const { xpEarned } = onCompleteDrill(activeDrill.id, evalRes.score);
        setLastXpBanner(xpEarned);
      } else if (recordedUrl) {
        setMicStatusMsg(
          'Đã lưu bản thu âm giọng của bạn! Hãy bấm "Nghe lại giọng của bạn" để đối chiếu nhịp điệu với giọng mẫu.'
        );
      } else {
        setMicStatusMsg(
          'Chưa nghe rõ giọng nói. Hãy lại gần micro hơn hoặc bấm "Hoàn thành bài đọc" bên dưới nếu không tiện bật micro.'
        );
      }
    },
    [activeDrill.englishText, activeDrill.id, onCompleteDrill, voiceRecorder]
  );

  const handleStartShadowRecording = async () => {
    if (isRecording) return;
    clearLoopTimer();
    setEchoLoop(false);
    if (!simultaneousShadow) {
      audioEngine.stopSpeech();
      setIsPlayingModel(false);
    }

    setMicStatusMsg(null);
    setLiveTranscript('');
    latestTranscriptRef.current = '';
    setSpeechResult(null);
    setLastXpBanner(null);

    const recorderOk = voiceRecorder.supported ? await voiceRecorder.start() : false;
    if (!recorderOk && !recController.supported) {
      setMicStatusMsg(
        'Trình duyệt hiện tại không hỗ trợ thu âm Micro. Bạn vẫn có thể nghe mẫu, nhại theo và bấm "Đánh dấu đã luyện chuẩn" bên dưới.'
      );
      return;
    }

    audioEngine.playMicStart();
    setRecordingSec(0);
    setIsRecording(true);

    if (simultaneousShadow) {
      playFullDrill(false);
    }

    if (recController.supported) {
      recController.start(
        (transcript) => {
          latestTranscriptRef.current = transcript;
          setLiveTranscript(transcript);
        },
        (errReason) => {
          if (!recorderOk) {
            setIsRecording(false);
            audioEngine.playMicStop();
            setMicStatusMsg(
              errReason === 'not-allowed' || errReason === 'service-not-allowed'
                ? 'Chưa có quyền dùng Micro. Bạn hãy cấp quyền hoặc tự luyện đọc theo mẫu bên dưới.'
                : 'Không nhận diện được giọng nói tự động. Bạn vẫn có thể tự luyện đọc và đánh dấu hoàn thành.'
            );
          }
        },
        () => {
          // Wait for explicit user Stop button press
        },
        { continuous: true }
      );
    }
  };

  const handleStopShadowRecording = () => {
    if (!isRecording) return;
    recController.stop();
    finalizeRecording(latestTranscriptRef.current);
  };

  const handlePlaySelfRecording = () => {
    if (!recordedAudioUrl) return;
    stopAllAudio();
    const audio = new Audio(recordedAudioUrl);
    selfAudioRef.current = audio;
    setIsPlayingSelf(true);
    audio.onended = () => {
      setIsPlayingSelf(false);
      selfAudioRef.current = null;
    };
    audio.onerror = () => {
      setIsPlayingSelf(false);
      selfAudioRef.current = null;
    };
    audio.play().catch(() => {
      setIsPlayingSelf(false);
    });
  };

  const handleManualSelfComplete = () => {
    audioEngine.playCorrect(1);
    const { xpEarned } = onCompleteDrill(activeDrill.id, 85);
    setLastXpBanner(xpEarned);
  };

  if (!isLevelUnlocked) {
    return (
      <div className="relative z-10 rounded-2xl journal-inner-card p-6 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-[#EAE5F5] dark:bg-[#22243E] border-2 border-[#181424] flex items-center justify-center mx-auto">
          <Lock className="w-5 h-5 text-[#554F73] dark:text-[#ACA6CF]" />
        </div>
        <h3 className="font-cartoon text-lg font-bold text-[#181424] dark:text-[#F2EFFA]">
          Bài luyện Nói &amp; Shadowing chặng {selectedLevel} đang khóa
        </h3>
        <p className="text-xs sm:text-sm text-[#554F73] dark:text-[#ACA6CF] max-w-md mx-auto">
          Hoàn thành chặng {highestUnlocked} hoặc làm Test xếp lớp để mở khóa Shadowing chặng {selectedLevel}. Bạn vẫn có thể luyện Nghe, Đọc, Viết ở các tab bên cạnh.
        </p>
        {onSelectLevel && (
          <button
            type="button"
            onClick={() => {
              audioEngine.playTap();
              onSelectLevel(highestUnlocked);
            }}
            className={`min-h-[42px] px-5 rounded-xl font-cartoon text-xs sm:text-sm font-bold cursor-pointer ${theme.btnPrimary}`}
          >
            Về luyện Shadowing chặng {highestUnlocked}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative z-10 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <StorybookDividerTitle title={`NÓI & SHADOWING · ${selectedLevel}`} />
          <p className="text-xs font-semibold text-[#D6D0F0] mt-0.5">
            Nghe mẫu → Nhại theo từng cụm → Ghi âm đối chiếu ({levelDrills.filter((d) => masteredIds.has(d.id)).length}/{levelDrills.length} bài thuộc)
          </p>
        </div>
      </div>

      {/* Main 2-Column Shadowing Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        {/* LEFT: Drill List */}
        <aside className="lg:col-span-4 space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#D6D0F0] px-1">
            Mẫu hội thoại chặng {selectedLevel} ({levelDrills.length} bài)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5">
            {levelDrills.map((drill, idx) => {
                    const isActive = drill.id === activeDrill.id;
                    const isDone = masteredIds.has(drill.id);
                    return (
                      <button
                        key={drill.id}
                        type="button"
                        onClick={() => {
                          resetPracticeState();
                          audioEngine.playTap();
                          setSelectedDrillId(drill.id);
                        }}
                        className={`p-3.5 rounded-2xl border-[3px] text-left transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                          isActive
                            ? 'bg-[#FFE380] text-[#181424] border-[#181424] shadow-[0_4px_0_#181424]'
                            : 'journal-inner-card hover:brightness-98'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className={`text-[11px] font-mono-num font-bold ${isActive ? 'text-[#322C4A]' : theme.accentText}`}>
                            Bài {idx + 1} · {drill.speakerRole}
                          </div>
                          <div className={`font-cartoon text-sm sm:text-base font-bold leading-snug ${isActive ? 'text-[#181424]' : 'text-[#181424] dark:text-[#F2EFFA]'}`}>
                            {drill.titleVi}
                          </div>
                        </div>

                        {isDone && (
                          <span className="w-6 h-6 rounded-full bg-[#45D68E] border-2 border-[#181424] text-[#112A1E] flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* RIGHT: Active Shadowing Studio */}
              <section className="lg:col-span-8 space-y-4 min-w-0">
                {/* Context & Controls Card */}
                <div className="rounded-2xl journal-inner-card p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className={`text-xs font-bold ${theme.accentText}`}>
                        {activeDrill.levelId} · {activeDrill.speakerRole}
                      </div>
                      <h2 className="font-cartoon text-xl sm:text-2xl font-bold text-[#181424] dark:text-[#F2EFFA] leading-snug">
                        {activeDrill.titleVi}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#322C4A] dark:text-[#D6D0F0]">
                        {activeDrill.contextVi}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <label className="sr-only" htmlFor="shadowing-voice-select">
                        Chọn giọng đọc mẫu
                      </label>
                      <select
                        id="shadowing-voice-select"
                        value={voice}
                        onChange={(e) => {
                          const nextVoice = e.target.value as TtsVoiceName;
                          setVoice(nextVoice);
                          audioEngine.setPreferredVoice(nextVoice);
                        }}
                        className="h-10 px-3 rounded-xl bg-[#F6F1E5] dark:bg-[#22243E] border-2 border-[#181424] dark:border-[#4E517A] text-xs font-bold text-[#181424] dark:text-[#F2EFFA] cursor-pointer"
                      >
                        {TTS_VOICES.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.labelVi}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Speed & Shadowing Guides Toolbar */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t-2 border-[#181424]/15 dark:border-[#4E517A]">
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EAE5F5] dark:bg-[#22243E] border-2 border-[#181424] dark:border-[#4E517A]">
                      {SPEEDS.map((sp) => (
                        <button
                          key={sp.value}
                          type="button"
                          onClick={() => {
                            audioEngine.playTap();
                            setSpeed(sp.value);
                          }}
                          className={`min-h-[32px] px-2.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                            speed === sp.value
                              ? 'bg-[#FFCA58] text-[#181424] border border-[#181424]'
                              : 'text-[#322C4A] dark:text-[#D6D0F0] hover:text-[#181424]'
                          }`}
                        >
                          {sp.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playTap();
                        setEchoLoop((v) => !v);
                      }}
                      className={`min-h-[38px] px-3 rounded-xl border-2 border-[#181424] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                        echoLoop
                          ? 'bg-[#45D68E] text-[#112A1E]'
                          : 'bg-white dark:bg-[#22243E] text-[#322C4A] dark:text-[#D6D0F0]'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      <span>Lặp Echo: {echoLoop ? 'BẬT' : 'TẮT'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowChunkGuide((v) => !v)}
                      className={`min-h-[38px] px-3 rounded-xl border-2 border-[#181424] text-xs font-bold cursor-pointer ${
                        showChunkGuide
                          ? 'bg-[#CFC8F3] text-[#181424]'
                          : 'bg-white dark:bg-[#22243E] text-[#322C4A] dark:text-[#D6D0F0]'
                      }`}
                    >
                      Nhịp ngắt &amp; Trọng âm
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowVietnamese((v) => !v)}
                      className={`min-h-[38px] px-3 rounded-xl border-2 border-[#181424] text-xs font-bold cursor-pointer ${
                        showVietnamese
                          ? 'bg-[#CFC8F3] text-[#181424]'
                          : 'bg-white dark:bg-[#22243E] text-[#322C4A] dark:text-[#D6D0F0]'
                      }`}
                    >
                      Dịch nghĩa
                    </button>
                  </div>

                  {/* Interactive Karaoke + Chunk Script Stage */}
                  <div className="rounded-2xl bg-[#221E43] dark:bg-[#191A2E] border-[3px] border-[#181424] dark:border-[#4E517A] p-4 sm:p-5 space-y-4 text-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#D6D0F0]">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Headphones className="w-3.5 h-3.5 text-[#52E09A]" />
                        <span>Chạm từng cụm câu bên dưới để nghe và nhại lại riêng từng đoạn</span>
                      </span>
                    </div>

                    {/* Karaoke Full Text */}
                    <div className="text-lg sm:text-2xl font-bold leading-relaxed flex flex-wrap items-baseline gap-x-1.5 gap-y-2">
                      {scriptTokens.map((tok, i) => {
                        const prevChunk = i > 0 ? scriptTokens[i - 1].chunkIdx : tok.chunkIdx;
                        const isChunkBoundary = i > 0 && tok.chunkIdx !== prevChunk;
                        const isSpokenNow =
                          activeWordIdx === tok.globalIdx ||
                          (activeChunkIndex !== null && activeChunkIndex === tok.chunkIdx);

                        return (
                          <React.Fragment key={`${tok.globalIdx}-${tok.word}`}>
                            {showChunkGuide && isChunkBoundary && (
                              <span
                                aria-hidden="true"
                                className="text-[#52E09A] font-mono-num font-bold mx-1 select-none"
                              >
                                /
                              </span>
                            )}
                            <span
                              className={`px-1 rounded-md transition-colors duration-100 ${
                                isSpokenNow
                                  ? 'bg-[#FFCA58] text-[#181424] shadow-[0_2px_0_#181424]'
                                  : showChunkGuide && tok.isStress
                                  ? 'text-white underline decoration-[#FFCA58] decoration-2 underline-offset-4'
                                  : 'text-[#EBE7F9]'
                              }`}
                            >
                              {tok.word}
                            </span>
                          </React.Fragment>
                        );
                      })}
                    </div>

                    {/* Clickable Chunk Drills */}
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-white/15">
                      {activeDrill.chunks.map((chunk, cIdx) => (
                        <button
                          key={cIdx}
                          type="button"
                          onClick={() => playSingleChunk(chunk.text, cIdx)}
                          className={`min-h-[36px] px-3 py-1.5 rounded-xl border-2 text-xs font-semibold text-left flex items-center gap-1.5 cursor-pointer transition-colors ${
                            activeChunkIndex === cIdx
                              ? 'bg-[#FFCA58] text-[#181424] border-[#181424]'
                              : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5 shrink-0 text-[#52E09A]" />
                          <span>Cụm {cIdx + 1}: &ldquo;{chunk.text}&rdquo;</span>
                        </button>
                      ))}
                    </div>

                    {showVietnamese && (
                      <div className="text-xs sm:text-sm text-[#D6D0F0] bg-white/8 rounded-xl px-3.5 py-2.5 border border-white/10">
                        <strong className="text-[#52E09A]">Nghĩa: </strong>
                        {activeDrill.vietnameseVi}
                      </div>
                    )}

                    <div className="text-xs sm:text-sm text-[#FFE380] font-semibold">
                      Mẹo Shadowing: {activeDrill.focusTipVi}
                    </div>
                  </div>

                  {/* Primary Action Buttons: Listen Full + Shadow Record */}
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
                      {!isPlayingModel ? (
                        <button
                          type="button"
                          onClick={() => playFullDrill(true)}
                          className={`min-h-[48px] px-5 rounded-2xl font-cartoon font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.btnSecondary}`}
                        >
                          <Volume2 className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
                          <span>Nghe giọng mẫu ({speed}x)</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={stopAllAudio}
                          className="btn-game-3d min-h-[48px] px-5 rounded-2xl bg-[#FFCA58] text-[#181424] border-[3px] border-[#181424] shadow-[0_3px_0_#181424] font-cartoon font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Square className="w-4 h-4 shrink-0 fill-current" />
                          <span>Dừng phát mẫu</span>
                        </button>
                      )}

                      {!isRecording ? (
                        <button
                          type="button"
                          onClick={handleStartShadowRecording}
                          className={`min-h-[48px] px-6 rounded-2xl font-cartoon font-bold text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.btnPrimary}`}
                        >
                          <Mic className="w-4 h-4 shrink-0" />
                          <span>Bắt đầu ghi âm</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleStopShadowRecording}
                          className="btn-game-3d min-h-[48px] px-6 rounded-2xl bg-[#FF6B7D] hover:bg-[#F25569] text-white border-[3px] border-[#181424] shadow-[0_3px_0_#181424] font-cartoon font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Square className="w-4 h-4 fill-current shrink-0" />
                          <span>
                            Dừng ghi âm &amp; Chấm điểm (
                            <span className="font-mono-num">
                              {String(Math.floor(recordingSec / 60)).padStart(2, '0')}:
                              {String(recordingSec % 60).padStart(2, '0')}
                            </span>
                            )
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={resetPracticeState}
                        className={`min-h-[48px] px-4 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer ${theme.btnDashed}`}
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Làm mới</span>
                      </button>
                    </div>

                    {isRecording && (
                      <p className="text-xs font-semibold text-[#C81E42] dark:text-[#FF9BB3]">
                        Đang ghi âm — hãy đọc hết trọn vẹn cả câu theo tốc độ tự nhiên rồi bấm &ldquo;Dừng ghi âm &amp; Chấm điểm&rdquo; khi bạn nói xong.
                      </p>
                    )}

                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#322C4A] dark:text-[#D6D0F0] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={simultaneousShadow}
                        onChange={(e) => setSimultaneousShadow(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#178A52] cursor-pointer"
                      />
                      <span>
                        Phát giọng mẫu cùng lúc khi bấm thu âm (Shadowing song song — nên dùng tai nghe)
                      </span>
                    </label>
                  </div>

                  {/* Live Transcript */}
                  {liveTranscript && (
                    <div className="rounded-xl bg-[#F6F1E5] dark:bg-[#22243E] border-2 border-[#181424]/20 dark:border-[#4E517A] px-4 py-3 text-sm text-[#181424] dark:text-[#F2EFFA]">
                      <span className="text-[#554F73] dark:text-[#ACA6CF] font-semibold">
                        Bạn vừa đọc:{' '}
                      </span>
                      <strong>&ldquo;{liveTranscript}&rdquo;</strong>
                    </div>
                  )}

                  {micStatusMsg && (
                    <div className={`rounded-xl ${theme.pinkBand} border-2 border-[#181424] px-4 py-2.5 text-xs sm:text-sm font-semibold`}>
                      {micStatusMsg}
                    </div>
                  )}

                  {/* A/B Side-by-Side Comparison Playback */}
                  {recordedAudioUrl && (
                    <div className="rounded-2xl bg-[#F6F1E5] dark:bg-[#22243E] border-[2.5px] border-[#181424] dark:border-[#4E517A] p-4 space-y-2.5">
                      <div className="text-xs font-bold text-[#181424] dark:text-[#F2EFFA]">
                        Đối chiếu trực tiếp (A/B Comparison)
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => playFullDrill(false)}
                          className={`min-h-[40px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${theme.btnSecondary}`}
                        >
                          <Volume2 className={`w-4 h-4 ${theme.accentText}`} />
                          <span>1. Nghe mẫu chuẩn</span>
                        </button>
                        <button
                          type="button"
                          onClick={handlePlaySelfRecording}
                          className={`btn-game-3d min-h-[40px] px-4 rounded-xl border-2 border-[#181424] text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                            isPlayingSelf
                              ? 'bg-[#FFCA58] text-[#181424]'
                              : 'bg-[#85D7FF] text-[#112638]'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>
                            {isPlayingSelf ? 'Đang phát giọng của bạn...' : '2. Nghe lại giọng của bạn'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Speech Recognition Word-by-Word Evaluation */}
                  {speechResult && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-2xl bg-white dark:bg-[#22243E] border-[3px] border-[#181424] dark:border-[#4E517A] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold text-[#181424] dark:text-[#F2EFFA]">
                          Kết quả khớp phát âm &amp; từ vựng
                        </span>
                        <span
                          className={`font-mono-num text-base font-bold ${
                            speechResult.score >= 70 ? theme.accentText : 'text-[#C8324B]'
                          }`}
                        >
                          {speechResult.score}%
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {speechResult.wordMatches.map((wm, idx) => (
                          <span
                            key={idx}
                            className={`px-2.5 py-1 rounded-lg border-2 border-[#181424] text-xs sm:text-sm font-bold ${
                              wm.matched
                                ? 'bg-[#45D68E] text-[#112A1E]'
                                : 'bg-[#FFE380] text-[#181424]'
                            }`}
                          >
                            {wm.word}
                          </span>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {/* XP Earned / Manual Self-Guided Complete */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {lastXpBanner !== null ? (
                      <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-[#181424] ${theme.mintBand} text-xs sm:text-sm font-bold`}>
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>Tuyệt vời! Bạn vừa nhận +{lastXpBanner} XP luyện Shadowing</span>
                      </div>
                    ) : (
                      <span className="text-xs text-[#554F73] dark:text-[#ACA6CF] font-semibold">
                        Không tiện bật Micro? Bạn có thể tự đọc nhại theo 3 lần rồi xác nhận hoàn thành:
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={handleManualSelfComplete}
                      className={`min-h-[40px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${theme.btnDashed}`}
                    >
                      <Check className="w-4 h-4" />
                      <span>Đánh dấu đã luyện chuẩn (+15 XP)</span>
                    </button>
                  </div>
            </div>
        </section>
      </div>
    </div>
  );
};

export const ShadowingStudioView: React.FC<ShadowingStudioViewProps> = ({
  progress,
  initialLevel,
  initialTopicId,
  onBack,
  onToggleMute,
  onCompleteDrill,
}) => {
  const activeThemeId = progress.theme === 'night_study' ? 'night_study' : 'game_lobby';
  const theme = GAME_THEMES[activeThemeId];
  const highestUnlocked = getHighestUnlockedLevel(progress.unlockedLevels);
  const [selectedLevel, setSelectedLevel] = useState<LevelId>(() => {
    if (initialLevel && progress.unlockedLevels.includes(initialLevel)) {
      return initialLevel;
    }
    return highestUnlocked;
  });
  const masteredIds = useMemo(
    () => new Set(progress.shadowedPhraseIds ?? []),
    [progress.shadowedPhraseIds]
  );

  return (
    <div className={`min-h-[100dvh] ${theme.canvasBg} flex flex-col transition-colors duration-200 pb-10 pb-safe`}>
      <header className={`${theme.headerBg} px-2.5 sm:px-8 py-2.5 sm:py-3 sticky top-0 z-30`}>
        <div className="max-w-[1200px] mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                audioEngine.playTap();
                onBack();
              }}
              aria-label="Quay lại"
              className="btn-game-3d h-10 w-10 rounded-full bg-[#3A356E] hover:bg-[#494387] border-2 border-[#181424] shadow-[0_2px_0_#181424] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <CartoonArrowIcon direction="left" className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#52E09A] uppercase tracking-wider truncate">
                Speaking · Luyện Đọc &amp; Phát Âm
              </div>
              <h1 className="font-cartoon text-sm sm:text-xl font-bold text-white text-cartoon-crisp truncate">
                PHÒNG SHADOWING
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-[#221E43] border-2 border-[#181424] text-xs font-mono-num font-bold text-white whitespace-nowrap">
              Đã thuộc: <span className="text-[#52E09A]">{masteredIds.size}/{SHADOWING_DRILLS.length}</span>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={progress.soundMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className={`h-10 w-10 rounded-xl ${theme.btnSecondary} flex items-center justify-center shrink-0 cursor-pointer`}
            >
              {progress.soundMuted ? (
                <VolumeX className="w-4 h-4 text-[#787196] dark:text-[#ACA6CF]" />
              ) : (
                <Volume2 className={`w-4 h-4 ${theme.accentText}`} />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-3 sm:px-8 pt-4 sm:pt-6">
        <div className="max-w-[1200px] mx-auto">
          <div className={`relative rounded-[24px] sm:rounded-[30px] bg-journal-paper ${theme.journalShellBorder} p-4 sm:p-6 lg:p-7 space-y-5`}>
            <JournalCornerVines />
            <div className="relative z-10 grid grid-cols-5 gap-1.5 sm:gap-2.5">
              {LEVELS.map((lvl) => {
                const unlocked = progress.unlockedLevels.includes(lvl.id);
                const active = selectedLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      if (!unlocked) return;
                      audioEngine.playTap();
                      setSelectedLevel(lvl.id);
                    }}
                    className={`p-2 sm:p-3 rounded-2xl border-[3px] text-left flex items-center justify-between gap-1 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      active
                        ? 'bg-[#45D68E] text-[#112A1E] border-[#181424] shadow-[0_4px_0_#181424]'
                        : 'journal-inner-card'
                    }`}
                  >
                    <span className="font-mono-num text-xs sm:text-sm font-bold">{lvl.id}</span>
                    {!unlocked && <Lock className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>

            <ShadowingWorkspace
              progress={progress}
              selectedLevel={selectedLevel}
              initialTopicId={initialTopicId}
              onCompleteDrill={onCompleteDrill}
              onSelectLevel={setSelectedLevel}
            />
          </div>
        </div>
      </main>
    </div>
  );
};
