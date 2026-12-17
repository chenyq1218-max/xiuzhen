import { Pause, Play, FastForward, StepForward, Volume2, VolumeX, RotateCcw } from 'lucide-react';
import { GameSpeed, NavTab, SectGameState } from '../cultivation/types';

interface SectTopBarProps {
  state: SectGameState;
  activeTab: NavTab;
  speed: GameSpeed;
  muted: boolean;
  readyBreakthroughCount: number;
  patriarchReady: boolean;
  onSelectTab: (tab: NavTab) => void;
  onSetSpeed: (speed: GameSpeed) => void;
  onStepSeason: () => void;
  onToggleMute: () => void;
  onReturnTitle: () => void;
}

export function SectTopBar({
  state,
  activeTab,
  speed,
  muted,
  readyBreakthroughCount,
  patriarchReady,
  onSelectTab,
  onSetSpeed,
  onStepSeason,
  onToggleMute,
  onReturnTitle,
}: SectTopBarProps) {
  const tabs: Array<{ id: NavTab; label: string }> = [
    { id: 'map', label: '仙山宗门' },
    {
      id: 'disciples',
      label: readyBreakthroughCount > 0 ? `门人名录 (${readyBreakthroughCount}可破境)` : '门人名录',
    },
    { id: 'alchemy', label: '丹器库房' },
    {
      id: 'expedition',
      label: state.activeMortalSession ? '秘境尘缘 (入镜中)' : '秘境尘缘',
    },
    {
      id: 'ascension',
      label: state.patriarch.ascended
        ? '宗主飞升 (已飞升)'
        : patriarchReady
          ? '宗主飞升 (可渡劫!)'
          : '宗主飞升',
    },
  ];

  return (
    <header className="sticky top-0 z-30 bg-[#182320] text-[#F5F1E8] border-b border-[#D8C7A0]/20">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Sect Wordmark */}
        <button
          type="button"
          onClick={onReturnTitle}
          className="font-serif text-lg sm:text-xl font-bold tracking-wide text-[#FAF6EC] hover:text-[#E6C782] transition-colors whitespace-nowrap shrink-0"
          title="返回开山界面"
        >
          {state.sectName}
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#E8CA83]' : 'text-[#C8CEC8] hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#D4A44C]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Time Flow Controls + Sound + Menu */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center bg-[#23322E] rounded-lg p-1 border border-white/10">
            <button
              type="button"
              onClick={() => onSetSpeed(0)}
              aria-label="暂停灵历"
              title="暂停"
              className={`px-2 py-1 rounded text-xs transition-colors ${
                speed === 0 ? 'bg-[#B5332A] text-white' : 'text-[#C8CEC8] hover:text-white'
              }`}
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSetSpeed(1)}
              aria-label="一倍速"
              title="1倍速推进"
              className={`px-2 py-1 rounded text-xs transition-colors ${
                speed === 1 ? 'bg-[#267262] text-white' : 'text-[#C8CEC8] hover:text-white'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSetSpeed(2)}
              aria-label="二倍速"
              title="2倍速推进"
              className={`px-2 py-1 rounded text-xs transition-colors ${
                speed === 2 ? 'bg-[#B58225] text-white' : 'text-[#C8CEC8] hover:text-white'
              }`}
            >
              <FastForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onStepSeason}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B5332A] hover:bg-[#992921] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <StepForward className="w-3.5 h-3.5" />
            <span>推进一季</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '开启音效' : '关闭音效'}
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#C8CEC8] hover:text-white hover:bg-white/10 transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            aria-label="返回主界面"
            title="返回开山界面"
            className="hidden md:flex w-8 h-8 rounded-md items-center justify-center text-[#C8CEC8] hover:text-white hover:bg-white/10 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
