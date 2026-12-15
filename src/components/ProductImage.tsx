import { useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
}

function StudioArtwork({ variant, alt }: { variant: string; alt: string }) {
  return (
    <div
      role="img"
      aria-label={alt}
      className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#F4F5F7] via-[#ECEEF2] to-[#E2E6EC] p-6 select-none"
    >
      {variant === 'keyboard' && (
        <svg viewBox="0 0 320 220" className="w-4/5 h-4/5 drop-shadow-md">
          <rect x="28" y="64" width="264" height="106" rx="10" fill="#181B22" />
          <rect x="34" y="70" width="252" height="94" rx="7" fill="#232732" />
          {/* Keycap rows */}
          {[0, 1, 2, 3].map((row) =>
            Array.from({ length: 10 }).map((_, col) => {
              const isIndigo = (row === 0 && col === 0) || (row === 3 && col === 9);
              return (
                <rect
                  key={`${row}-${col}`}
                  x={44 + col * 23}
                  y={80 + row * 20}
                  width={19}
                  height={15}
                  rx="3"
                  fill={isIndigo ? '#4F46E5' : row === 0 ? '#323846' : '#2B303D'}
                />
              );
            })
          )}
          <rect x="90" y="140" width="110" height="15" rx="3" fill="#323846" />
          <circle cx="272" cy="86" r="7" fill="#94A3B8" />
          <circle cx="272" cy="86" r="3" fill="#181B22" />
        </svg>
      )}
      {variant === 'speaker' && (
        <svg viewBox="0 0 320 220" className="w-4/5 h-4/5 drop-shadow-md">
          <rect x="92" y="34" width="136" height="154" rx="14" fill="#181B22" />
          <rect x="102" y="44" width="116" height="134" rx="9" fill="#232833" />
          <circle cx="160" cy="82" r="18" fill="#14171D" stroke="#475569" strokeWidth="2" />
          <circle cx="160" cy="82" r="6" fill="#4F46E5" />
          <circle cx="160" cy="136" r="32" fill="#14171D" stroke="#334155" strokeWidth="2.5" />
          <circle cx="160" cy="136" r="13" fill="#2A303E" />
          <rect x="138" y="188" width="44" height="5" rx="2.5" fill="#94A3B8" />
        </svg>
      )}
      {variant === 'ceramic' && (
        <svg viewBox="0 0 320 220" className="w-4/5 h-4/5 drop-shadow-md">
          <ellipse cx="160" cy="182" rx="68" ry="10" fill="#CBD5E1" />
          <path
            d="M112 104 L208 104 L196 176 C195 182 125 182 124 176 Z"
            fill="#F8FAFC"
            stroke="#CBD5E1"
            strokeWidth="2"
          />
          <path
            d="M204 118 C228 118 232 154 202 158"
            fill="none"
            stroke="#94A3B8"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M110 44 L210 44 L182 104 L138 104 Z"
            fill="#1E222B"
          />
          <line x1="138" y1="54" x2="148" y2="96" stroke="#334155" strokeWidth="2" />
          <line x1="160" y1="54" x2="160" y2="96" stroke="#4F46E5" strokeWidth="2" />
          <line x1="182" y1="54" x2="172" y2="96" stroke="#334155" strokeWidth="2" />
        </svg>
      )}
      {variant === 'stand' && (
        <svg viewBox="0 0 320 220" className="w-4/5 h-4/5 drop-shadow-md">
          <path
            d="M68 164 L236 164 L224 174 L60 174 Z"
            fill="#181B22"
          />
          <path
            d="M78 72 L248 118 L238 128 L68 82 Z"
            fill="#272C37"
          />
          <path
            d="M196 106 L220 164 L202 164 L180 102 Z"
            fill="#1E222B"
          />
          <line x1="78" y1="76" x2="240" y2="120" stroke="#4F46E5" strokeWidth="2.5" />
          <circle cx="198" cy="134" r="7" fill="#ECEEF2" />
        </svg>
      )}
      {variant === 'weekender' && (
        <svg viewBox="0 0 320 220" className="w-4/5 h-4/5 drop-shadow-md">
          <path
            d="M126 76 C126 42 194 42 194 76"
            fill="none"
            stroke="#181B22"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <rect x="64" y="76" width="192" height="104" rx="18" fill="#232833" />
          <rect x="64" y="152" width="192" height="28" rx="10" fill="#14171D" />
          <line x1="74" y1="98" x2="246" y2="98" stroke="#4F46E5" strokeWidth="2.5" />
          <rect x="114" y="76" width="12" height="104" fill="#181B22" />
          <rect x="194" y="76" width="12" height="104" fill="#181B22" />
          <rect x="148" y="114" width="24" height="14" rx="3" fill="#334155" />
        </svg>
      )}
      {!['keyboard', 'speaker', 'ceramic', 'stand', 'weekender'].includes(variant) && (
        <svg viewBox="0 0 320 220" className="w-4/5 h-4/5 drop-shadow-sm">
          <rect x="96" y="48" width="128" height="124" rx="14" fill="#1E222B" />
          <rect x="114" y="68" width="92" height="84" rx="8" fill="#2A303E" />
          <circle cx="160" cy="110" r="22" fill="none" stroke="#4F46E5" strokeWidth="3" />
          <circle cx="160" cy="110" r="6" fill="#E2E8F0" />
        </svg>
      )}
    </div>
  );
}

export function ProductImage({ src, alt, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed || src.startsWith('svg:')) {
    const variant = src?.startsWith('svg:') ? src.slice(4) : 'generic';
    return (
      <div className={`overflow-hidden ${className}`}>
        <StudioArtwork variant={variant} alt={alt} />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#F4F5F7] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
