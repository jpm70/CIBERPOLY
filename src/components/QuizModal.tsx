import { CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import { EDUCATION_DIFFICULTY_META } from '../game/educationData';
import { QUIZ_QUESTIONS } from '../game/quizData';
import { BUY_QUIZ_DISCOUNT_RATE, DEBT_QUIZ_DISCOUNT_RATE } from '../game/rules';
import { ActiveQuiz } from '../game/types';

interface QuizModalProps {
  quiz: ActiveQuiz;
  onAnswer: (optionIndex: number) => void;
  onClose: () => void;
}

export function QuizModal({ quiz, onAnswer, onClose }: QuizModalProps) {
  const question = QUIZ_QUESTIONS.find((q) => q.id === quiz.questionId)!;
  const { selected: selectedIndex, context, subjectLabel } = quiz;
  const discountPercent = (context === 'buy' ? BUY_QUIZ_DISCOUNT_RATE : DEBT_QUIZ_DISCOUNT_RATE) * 100;
  const answered = selectedIndex !== null;
  const isCorrect = selectedIndex === question.correctIndex;
  const tierMeta = EDUCATION_DIFFICULTY_META[question.difficulty];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-label={`Reto de ciberseguridad: ${question.topic}`}
    >
      <div className="animate-modal-in w-full max-w-lg max-h-[92vh] overflow-y-auto thin-scroll bg-[#0d1628] border border-cyan-500/60 rounded-lg shadow-[0_26px_80px_rgba(0,0,0,0.85)]">
        <div className="px-5 py-3.5 bg-[#091122] border-b border-[#1f3050] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-cyan-300">
            <HelpCircle className="w-5 h-5 shrink-0" />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300 leading-none">
                Reto educativo · {tierMeta.label}
              </p>
              <p className="font-mono-num text-[11px] text-slate-400 mt-1">
                {question.topic} · {context === 'buy' ? `−${discountPercent}% al comprar` : `−${discountPercent}% en la deuda`}
              </p>
            </div>
          </div>
          <span className="text-[11px] text-slate-400 text-right truncate max-w-[150px]">
            {subjectLabel}
          </span>
        </div>

        <div className="p-5 space-y-4">
          <h2 className="font-display font-bold text-base sm:text-lg text-white leading-snug">
            {question.question}
          </h2>

          <div className="space-y-2">
            {quiz.order.map((idx, position) => {
              const option = question.options[idx];
              const isSelected = selectedIndex === idx;
              const isRightOption = idx === question.correctIndex;
              let styleClass =
                'bg-[#111d34] border-[#253759] text-slate-100 hover:border-cyan-400/70 hover:bg-[#172643] cursor-pointer';

              if (answered) {
                if (isRightOption) {
                  styleClass = 'bg-emerald-950/70 border-emerald-400 text-emerald-100 cursor-default';
                } else if (isSelected) {
                  styleClass = 'bg-rose-950/70 border-rose-400 text-rose-100 cursor-default';
                } else {
                  styleClass = 'bg-[#0b1324] border-[#1b2842] text-slate-500 cursor-default';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={answered}
                  onClick={() => onAnswer(idx)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-md border text-sm transition-colors flex items-start gap-2.5 ${styleClass}`}
                >
                  <span className="font-mono-num text-xs font-bold opacity-80 mt-0.5 shrink-0">
                    {String.fromCharCode(65 + position)}.
                  </span>
                  <span className="flex-1 leading-snug">{option}</span>
                  {answered && isRightOption && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  )}
                  {answered && isSelected && !isRightOption && (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          {answered && (
            <div
              className={`rounded-md border p-3.5 space-y-1.5 text-sm ${
                isCorrect
                  ? 'bg-emerald-950/40 border-emerald-500/50'
                  : 'bg-rose-950/40 border-rose-500/50'
              }`}
            >
              <p
                className={`font-display font-bold text-sm ${
                  isCorrect ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {isCorrect
                  ? `¡Correcto! Obtienes −${discountPercent}% de descuento.`
                  : 'Respuesta incorrecta. Se mantiene el importe normal.'}
              </p>
              <p className="text-xs text-slate-200 leading-relaxed">
                {question.explanation}
              </p>
            </div>
          )}

          {answered && (
            <button
              type="button"
              onClick={onClose}
              autoFocus
              className="w-full py-2.5 text-sm font-bold rounded-md bg-cyan-400 text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer"
            >
              Continuar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
