import { useState } from 'react';
import { Dices, ScrollText, ArrowRight, RotateCcw } from 'lucide-react';
import { DOCTRINES, SECT_ASSETS, SECT_NAME_SUGGESTIONS, SECT_RANKS } from '../cultivation/data';
import { SectDoctrineId, SectGameState } from '../cultivation/types';
import { ResilientImage } from './ResilientImage';

interface SectFoundingScreenProps {
  existingSave: SectGameState | null;
  onContinueSave: () => void;
  onFoundSect: (sectName: string, patriarchName: string, doctrine: SectDoctrineId) => void;
}

export function SectFoundingScreen({
  existingSave,
  onContinueSave,
  onFoundSect,
}: SectFoundingScreenProps) {
  const [sectName, setSectName] = useState('青云问道宗');
  const [patriarchName, setPatriarchName] = useState('玄微子');
  const [doctrine, setDoctrine] = useState<SectDoctrineId>('sword');

  const rollRandomSectName = () => {
    const others = SECT_NAME_SUGGESTIONS.filter((n) => n !== sectName);
    setSectName(others[Math.floor(Math.random() * others.length)] ?? '青云问道宗');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFoundSect(sectName, patriarchName, doctrine);
  };

  return (
    <div className="min-h-screen bg-[#182320] text-[#221F1A] flex flex-col">
      {/* Top Hero Panorama */}
      <div className="relative flex-1 flex items-center justify-center py-10 px-4 sm:px-6 overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={SECT_ASSETS.mountainMap}
            alt="水墨青绿仙山宗门全景"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#131C1A]/60 via-[#131C1A]/45 to-[#131C1A]/80" />
        </div>

        <div className="relative z-10 max-w-[1160px] w-full grid lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Calligraphic Title & Lore */}
          <div className="lg:col-span-5 flex flex-col justify-between text-[#F7F3EA] py-4 space-y-6">
            <div className="space-y-4">
              <p className="text-xs font-mono tracking-[0.22em] text-[#E6C782] uppercase">
                XIANXIA SECT CHRONICLE · INK SCROLL EDITION
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-bold leading-[1.18] text-[#FAF7F0] drop-shadow-sm">
                论如何建立一个修仙门派
              </h1>
              <p className="text-base text-[#E6E2D6] leading-relaxed">
                水墨仙山开宗立派，亲手经营你的万古仙门。于云海群峰之上修建大殿、灵田与丹阁，广纳天灵根奇才，见证门人红尘结缘、炼丹破境、御剑秘境，终成一代仙道圣地。
              </p>
            </div>

            {/* Continue Save Card if exists */}
            {existingSave && (
              <div className="paper-surface rounded-xl p-5 border border-[#C6B89A] shadow-xl space-y-3 text-[#221F1A]">
                <div className="flex items-center justify-between text-xs text-[#645C50]">
                  <span className="font-medium text-[#B5332A]">检测到本地宗门玉简存档</span>
                  <span className="font-mono tabular-nums">
                    太初 {existingSave.year} 年 · {existingSave.disciples.length} 名门人
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <div className="font-serif text-xl font-bold text-[#1E1B16]">
                    {existingSave.sectName}
                  </div>
                  <div className="text-xs text-[#267262] font-medium">
                    {SECT_RANKS[existingSave.rankIndex]?.name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onContinueSave}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#267262] hover:bg-[#1E5C4F] text-[#FAF7F0] text-sm font-medium transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <ScrollText className="w-4 h-4" />
                  <span>续接仙途（继续当前宗门）</span>
                </button>
              </div>
            )}
          </div>

          {/* Right Rice-Paper Scroll Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 paper-surface rounded-2xl border border-[#C9BCA0] shadow-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#221F1A]/12 pb-4">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#1E1B16]">立山门 · 定道统</h2>
                  <p className="text-xs text-[#645C50] mt-1">
                    题写宗门匾额并选定创派方针，即刻统御仙山六峰
                  </p>
                </div>
                <div className="w-10 h-10 rounded-md border-2 border-[#B5332A] text-[#B5332A] font-serif font-bold text-xs flex items-center justify-center leading-none select-none shrink-0">
                  仙门
                  <br />
                  敕印
                </div>
              </div>

              {/* Names Row */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="sect-name" className="text-xs font-medium text-[#4D463C]">
                    宗门名号
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="sect-name"
                      type="text"
                      maxLength={10}
                      value={sectName}
                      onChange={(e) => setSectName(e.target.value)}
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg bg-white/80 border border-[#221F1A]/18 text-sm text-[#1E1B16] font-medium focus:outline-none focus:border-[#B5332A]"
                    />
                    <button
                      type="button"
                      onClick={rollRandomSectName}
                      title="随机名号"
                      className="px-3 py-2.5 rounded-lg bg-[#EAE3D2] hover:bg-[#DFD6C0] border border-[#221F1A]/15 text-[#3B352C] transition-colors shrink-0"
                    >
                      <Dices className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="patriarch-name" className="text-xs font-medium text-[#4D463C]">
                    掌门道号
                  </label>
                  <input
                    id="patriarch-name"
                    type="text"
                    maxLength={8}
                    value={patriarchName}
                    onChange={(e) => setPatriarchName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white/80 border border-[#221F1A]/18 text-sm text-[#1E1B16] font-medium focus:outline-none focus:border-[#B5332A]"
                  />
                </div>
              </div>

              {/* Doctrine Cards */}
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-[#4D463C]">择定宗门立派方针</div>
                <div className="grid sm:grid-cols-3 gap-3">
                  {DOCTRINES.map((doc) => {
                    const active = doctrine === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => setDoctrine(doc.id)}
                        className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                          active
                            ? 'bg-white border-[#B5332A] shadow-sm'
                            : 'bg-[#ECE6D8]/70 border-[#221F1A]/12 hover:border-[#221F1A]/30'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-serif text-base font-bold text-[#1E1B16]">
                              {doc.name}
                            </span>
                            {active && (
                              <span className="text-[11px] font-medium text-[#B5332A]">已选</span>
                            )}
                          </div>
                          <div className="text-xs text-[#6B6254]">{doc.subtitle}</div>
                          <p className="text-xs text-[#4D463C] leading-relaxed pt-1">
                            {doc.description}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-[#221F1A]/10 text-[11px] font-medium text-[#267262]">
                          {doc.bonusSummary}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#221F1A]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-[#645C50]">
                {existingSave ? (
                  <span className="inline-flex items-center gap-1">
                    <RotateCcw className="w-3.5 h-3.5" /> 开辟新宗门将覆盖现有本地存档
                  </span>
                ) : (
                  '单机畅玩 · 自动保存进度至本地浏览器'
                )}
              </span>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-lg bg-[#B5332A] hover:bg-[#992921] text-[#FAF7F0] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>开山立派 · 踏入仙途</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
