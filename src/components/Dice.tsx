const PIP_MAP: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

function DieFace({
  value,
  rolling,
  doubles,
}: {
  value: number;
  rolling: boolean;
  doubles: boolean;
}) {
  const safeVal = Math.min(6, Math.max(1, value));
  const pips = PIP_MAP[safeVal];

  return (
    <div
      className={`w-11 h-11 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center border transition-transform ${
        doubles
          ? 'bg-slate-50 border-amber-400 shadow-[0_6px_18px_rgba(245,158,11,0.3)]'
          : 'bg-slate-100 border-slate-300 shadow-[0_6px_14px_rgba(0,0,0,0.5)]'
      } ${rolling ? 'animate-dice-roll' : ''}`}
      style={{ boxShadow: 'inset 0 -3px 0 rgba(15,23,42,0.18), 0 6px 14px rgba(0,0,0,0.45)' }}
      aria-label={`Dado ${safeVal}`}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {pips.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="9.5"
            fill={safeVal === 1 ? '#dc2626' : '#0f172a'}
          />
        ))}
      </svg>
    </div>
  );
}

export function DicePair({
  dice,
  rolling,
  hasRolled = true,
}: {
  dice: [number, number];
  rolling: boolean;
  hasRolled?: boolean;
}) {
  const isDoubles = hasRolled && dice[0] === dice[1];
  const total = dice[0] + dice[1];

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="flex items-center gap-2.5">
        <DieFace value={dice[0]} rolling={rolling} doubles={isDoubles} />
        <DieFace value={dice[1]} rolling={rolling} doubles={isDoubles} />
      </div>
      <div className="flex items-center gap-2 font-mono-num text-[11px] text-slate-300">
        <span>{hasRolled ? `Total ${total}` : 'Listo para tirar'}</span>
        {isDoubles && (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300 font-semibold">Dobles</span>
          </>
        )}
      </div>
    </div>
  );
}
