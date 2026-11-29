export type KantaMood = 'happy' | 'cheer' | 'think' | 'read';

interface KantaMascotProps {
  size?: number;
  mood?: KantaMood;
  className?: string;
  animated?: boolean;
}

/**
 * Kanta si burung hantu: maskot AksaraKanta yang menemani anak di setiap langkah.
 * Murni SVG (tanpa aset eksternal) agar ringan dan tetap tampil saat offline.
 */
export function KantaMascot({
  size = 120,
  mood = 'happy',
  className = '',
  animated = true,
}: KantaMascotProps) {
  const wingUp = mood === 'cheer';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      aria-hidden="true"
      className={`${animated ? 'animate-bob' : ''} ${className}`}
    >
      {/* bayangan */}
      <ellipse cx="100" cy="194" rx="46" ry="5" fill="#1F2A44" opacity="0.08" />

      {/* sayap */}
      {wingUp ? (
        <>
          <path d="M34 112 C 10 92, 14 62, 30 54 C 40 76, 44 94, 52 112 Z" fill="#5476D8" />
          <path d="M166 112 C 190 92, 186 62, 170 54 C 160 76, 156 94, 148 112 Z" fill="#5476D8" />
        </>
      ) : (
        <>
          <path d="M36 104 C 22 124, 26 152, 44 164 C 46 142, 48 124, 54 108 Z" fill="#5476D8" />
          <path d="M164 104 C 178 124, 174 152, 156 164 C 154 142, 152 124, 146 108 Z" fill="#5476D8" />
        </>
      )}

      {/* badan */}
      <ellipse cx="100" cy="118" rx="64" ry="70" fill="#6B8CE8" />
      <ellipse cx="100" cy="136" rx="40" ry="44" fill="#DCE6FF" />
      <path d="M84 126 q8 6 16 0 q8 6 16 0" stroke="#B9C9F5" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M84 142 q8 6 16 0 q8 6 16 0" stroke="#B9C9F5" strokeWidth="3" fill="none" strokeLinecap="round" />

      {/* telinga */}
      <path d="M46 66 L58 34 L76 62 Z" fill="#6B8CE8" />
      <path d="M154 66 L142 34 L124 62 Z" fill="#6B8CE8" />

      {/* mata */}
      <circle cx="74" cy="90" r="25" fill="#FFFFFF" />
      <circle cx="126" cy="90" r="25" fill="#FFFFFF" />
      <g className={animated ? 'animate-blink' : ''} style={{ transformOrigin: '100px 92px' }}>
        {mood === 'think' ? (
          <>
            <circle cx="80" cy="84" r="10" fill="#1F2A44" />
            <circle cx="132" cy="84" r="10" fill="#1F2A44" />
          </>
        ) : mood === 'read' ? (
          <>
            <circle cx="74" cy="98" r="10" fill="#1F2A44" />
            <circle cx="126" cy="98" r="10" fill="#1F2A44" />
          </>
        ) : (
          <>
            <circle cx="77" cy="92" r="11" fill="#1F2A44" />
            <circle cx="123" cy="92" r="11" fill="#1F2A44" />
          </>
        )}
      </g>
      <circle cx="81" cy="87" r="3.5" fill="#FFFFFF" />
      <circle cx="127" cy="87" r="3.5" fill="#FFFFFF" />

      {/* pipi */}
      <circle cx="54" cy="112" r="7" fill="#F9A8C9" opacity="0.7" />
      <circle cx="146" cy="112" r="7" fill="#F9A8C9" opacity="0.7" />

      {/* paruh */}
      {mood === 'cheer' ? (
        <path d="M90 110 L110 110 L100 126 Z" fill="#FDBA4D" stroke="#D9922A" strokeWidth="2" strokeLinejoin="round" />
      ) : (
        <path d="M92 110 L108 110 L100 122 Z" fill="#FDBA4D" stroke="#D9922A" strokeWidth="2" strokeLinejoin="round" />
      )}

      {/* kaki */}
      <ellipse cx="80" cy="186" rx="12" ry="6" fill="#FDBA4D" />
      <ellipse cx="120" cy="186" rx="12" ry="6" fill="#FDBA4D" />

      {/* buku saat membaca */}
      {mood === 'read' && (
        <g>
          <path d="M60 150 L100 160 L140 150 L140 178 L100 188 L60 178 Z" fill="#FFFFFF" stroke="#1F2A44" strokeWidth="3" strokeLinejoin="round" />
          <line x1="100" y1="160" x2="100" y2="188" stroke="#1F2A44" strokeWidth="3" />
          <line x1="70" y1="162" x2="92" y2="167" stroke="#FDBA4D" strokeWidth="3" strokeLinecap="round" />
          <line x1="108" y1="167" x2="130" y2="162" stroke="#34A372" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {/* topi wisuda kecil */}
      <g transform="translate(100 40)">
        <path d="M-30 0 L0 -12 L30 0 L0 12 Z" fill="#1F2A44" />
        <rect x="-14" y="4" width="28" height="9" rx="3" fill="#1F2A44" />
        <path d="M24 2 L28 20" stroke="#FDBA4D" strokeWidth="3" strokeLinecap="round" />
        <circle cx="28" cy="22" r="4" fill="#FDBA4D" />
      </g>
    </svg>
  );
}
