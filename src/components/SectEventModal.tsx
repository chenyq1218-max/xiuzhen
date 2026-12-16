import { ScrollText } from 'lucide-react';
import { ActiveSectEvent, SectResources } from '../cultivation/types';

interface SectEventModalProps {
  event: ActiveSectEvent | null;
  resources: SectResources;
  onChoose: (choiceId: string) => void;
}

export function SectEventModal({ event, resources, onChoose }: SectEventModalProps) {
  if (!event) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#121917]/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sect-event-title"
    >
      <div className="paper-surface rounded-2xl border-2 border-[#C8B48B] max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[#221F1A]/12 pb-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#B5332A] flex items-center gap-1.5">
              <ScrollText className="w-3.5 h-3.5" />
              <span>{event.subtitle}</span>
            </p>
            <h2 id="sect-event-title" className="font-serif text-2xl font-bold text-[#1E1B16]">
              {event.title}
            </h2>
          </div>
          <div className="w-10 h-10 rounded border-2 border-[#B5332A] text-[#B5332A] font-serif text-[11px] font-bold flex items-center justify-center leading-tight shrink-0 select-none">
            宗门
            <br />
            急报
          </div>
        </div>

        <p className="text-sm sm:text-base text-[#2E2922] leading-relaxed">
          {event.description}
        </p>

        <div className="space-y-2.5 pt-1">
          {event.choices.map((choice) => {
            const lacksStones = Boolean(choice.costStones && resources.spiritStones < choice.costStones);
            const lacksHerbs = Boolean(choice.costHerbs && resources.spiritHerbs < choice.costHerbs);
            const disabled = lacksStones || lacksHerbs;

            return (
              <button
                key={choice.id}
                type="button"
                disabled={disabled}
                onClick={() => onChoose(choice.id)}
                className={`w-full text-left p-4 rounded-xl border transition-all space-y-1 ${
                  disabled
                    ? 'bg-[#E5DEC9]/60 border-[#221F1A]/10 text-[#8A8172] cursor-not-allowed'
                    : 'bg-white/85 hover:bg-white border-[#221F1A]/15 hover:border-[#B5332A]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold text-[#1E1B16]">{choice.label}</span>
                  {disabled && <span className="text-xs text-[#B5332A] shrink-0">资源不足</span>}
                </div>
                <p className="text-xs text-[#595146]">{choice.hint}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
