import { TokenId } from '../game/types';

export function TokenIcon({
  token,
  color,
  size = 18,
  className = '',
}: {
  token: TokenId;
  color: string;
  size?: number;
  className?: string;
}) {
  const stroke = '#070b14';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {token === 'lock' && (
        <>
          <path
            d="M7 11V8a5 5 0 0 1 10 0v3"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <rect x="4" y="10.5" width="16" height="10.5" rx="2.5" fill={color} stroke={stroke} strokeWidth="1.2" />
          <circle cx="12" cy="15.2" r="1.6" fill={stroke} />
          <path d="M12 16.5v2" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
      {token === 'terminal' && (
        <>
          <rect x="2.5" y="4" width="19" height="16" rx="2.5" fill={color} stroke={stroke} strokeWidth="1.2" />
          <path
            d="M6.5 9.5l3.5 3-3.5 3M11.5 15.5H17"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {token === 'shield' && (
        <>
          <path
            d="M12 2.5L4 6v6.2c0 4.6 3.4 8.2 8 9.3 4.6-1.1 8-4.7 8-9.3V6l-8-3.5z"
            fill={color}
            stroke={stroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M9 12l2 2 4.2-4.2"
            stroke={stroke}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {token === 'bug' && (
        <>
          <path
            d="M8.5 7.5a3.5 3.5 0 0 1 7 0M4 10.5h3M17 10.5h3M3.5 14h3.5M17 14h3.5M5 18l2.5-2M19 18l-2.5-2"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <ellipse cx="12" cy="13.5" rx="5.2" ry="6.2" fill={color} stroke={stroke} strokeWidth="1.2" />
          <path d="M12 8.2v10.5" stroke={stroke} strokeWidth="1.6" />
        </>
      )}
      {token === 'satellite' && (
        <>
          <path
            d="M5 19l4-4M14 4l6 6M9 9l6 6"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect
            x="8"
            y="8"
            width="8"
            height="8"
            rx="1.5"
            transform="rotate(-45 12 12)"
            fill={color}
            stroke={stroke}
            strokeWidth="1.2"
          />
          <rect x="2.8" y="6.8" width="5" height="3.2" rx="0.8" transform="rotate(-45 5.3 8.4)" fill={color} stroke={stroke} strokeWidth="1" />
          <rect x="16.2" y="14" width="5" height="3.2" rx="0.8" transform="rotate(-45 18.7 15.6)" fill={color} stroke={stroke} strokeWidth="1" />
          <path d="M4.5 15.5a4 4 0 0 1 4 4" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
        </>
      )}
      {token === 'skull' && (
        <>
          <path
            d="M12 2.8c-4.5 0-7.8 3.2-7.8 7.5 0 2.5 1.1 4.4 2.7 5.6V19a1.8 1.8 0 0 0 1.8 1.8h6.6a1.8 1.8 0 0 0 1.8-1.8v-3.1c1.6-1.2 2.7-3.1 2.7-5.6 0-4.3-3.3-7.5-7.8-7.5z"
            fill={color}
            stroke={stroke}
            strokeWidth="1.2"
          />
          <circle cx="9.2" cy="11" r="1.8" fill={stroke} />
          <circle cx="14.8" cy="11" r="1.8" fill={stroke} />
          <path d="M10.5 17v3M13.5 17v3" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function CiberpolyLogo({ className = '' }: { className?: string }) {
  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <div className="relative flex items-center gap-2 px-4 py-1.5 bg-[#0a101d] border border-cyan-400/50 shadow-[0_0_24px_rgba(34,211,238,0.16)] -rotate-1">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2.5L4 6.2v5.8c0 4.8 3.4 8.4 8 9.5 4.6-1.1 8-4.7 8-9.5V6.2L12 2.5z"
            fill="#0e223d"
            stroke="#22d3ee"
            strokeWidth="1.8"
          />
          <path
            d="M8.5 11.5L12 8l3.5 3.5M12 8v8"
            stroke="#22d3ee"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="font-display font-extrabold tracking-[0.14em] text-slate-50 text-xl sm:text-2xl leading-none">
          CIBERPOLY
        </span>
      </div>
      <span className="mt-1.5 font-mono-num text-[10px] tracking-[0.26em] uppercase text-cyan-300/80">
        Edición Ciberseguridad
      </span>
    </div>
  );
}
