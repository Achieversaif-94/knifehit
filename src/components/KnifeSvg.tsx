import { getKnifeSpec } from '../game/knives';
import type { KnifeId } from '../game/types';

export function AppleIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12.2 6.8c.2-2 .9-3.4 2.5-4.1"
        fill="none"
        stroke="#73452a"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M13 5.2c2.1-2.2 5.4-1.8 5.2.6-2 1.2-4.2.9-5.2-.6z"
        fill="#53b84c"
        stroke="#275c24"
        strokeWidth="0.9"
      />
      <path
        d="M12 7.5c-2.6-1.9-7-.4-7 5.2 0 4.8 3.2 8.7 5.7 8.7 1 0 1.1-.6 1.3-.6s.3.6 1.3.6c2.5 0 5.7-3.9 5.7-8.7 0-5.6-4.4-7.1-7-5.2z"
        fill="#dc2e2e"
        stroke="#631214"
        strokeWidth="1.2"
      />
      <ellipse cx="9" cy="11.2" rx="1.4" ry="2.6" transform="rotate(18 9 11.2)" fill="#ff9e95" opacity="0.8" />
    </svg>
  );
}

/** Compact silhouette for the left-edge remaining knife queue. */
export function KnifeQueueIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 36 14"
      className={`w-8 h-3 transition-opacity duration-150 ${active ? 'opacity-100' : 'opacity-25'}`}
      aria-hidden="true"
    >
      <path
        d="M2 7 L14 3.5 L24 4.5 L24 9.5 L14 10.5 Z"
        fill={active ? '#eef3f7' : 'none'}
        stroke={active ? '#1d2730' : '#9aaab5'}
        strokeWidth="1.2"
      />
      <rect x="23.5" y="2.8" width="2.4" height="8.4" rx="1" fill={active ? '#d6a456' : '#657582'} />
      <rect
        x="25.8"
        y="4.2"
        width="8.5"
        height="5.6"
        rx="2"
        fill={active ? '#6d4429' : 'none'}
        stroke={active ? '#2b180d' : '#657582'}
        strokeWidth="1.1"
      />
    </svg>
  );
}

/** Full colored preview SVG matching the Canvas2D blade artwork for the Armory modal. */
export function KnifePreviewSvg({
  knifeId,
  className = 'w-10 h-24',
}: {
  knifeId: KnifeId;
  className?: string;
}) {
  const spec = getKnifeSpec(knifeId);

  return (
    <svg viewBox="0 0 48 128" className={className} aria-hidden="true">
      {/* Blade */}
      {spec.style === 'cleaver' ? (
        <>
          <path
            d="M14 66 L10 18 L24 6 L36 16 L34 66 Z"
            fill={spec.bladeColor}
            stroke="#131c22"
            strokeWidth="1.8"
          />
          <path d="M24 6 L36 16 L34 66 L26 66 Z" fill={spec.bladeEdge} />
          <circle cx="17" cy="24" r="3" fill="#1b262e" />
        </>
      ) : spec.style === 'tanto' ? (
        <>
          <path
            d="M16 66 L16 20 L24 6 L32 18 L31 66 Z"
            fill={spec.bladeColor}
            stroke="#131c22"
            strokeWidth="1.8"
          />
          <path d="M24 6 L32 18 L31 66 L25 66 Z" fill={spec.bladeEdge} />
        </>
      ) : spec.style === 'kunai' ? (
        <>
          <path
            d="M21 66 L12 36 L24 6 L36 36 L27 66 Z"
            fill={spec.bladeColor}
            stroke="#131c22"
            strokeWidth="1.8"
          />
          <path d="M24 6 L36 36 L27 66 L24 66 Z" fill={spec.bladeEdge} />
        </>
      ) : (
        <>
          <path
            d="M16 66 Q14 34 24 6 Q34 34 32 66 Z"
            fill={spec.bladeColor}
            stroke="#131c22"
            strokeWidth="1.8"
          />
          <path d="M24 6 Q34 34 32 66 L24 66 Z" fill={spec.bladeEdge} />
          {spec.style === 'damascus' && (
            <path
              d="M18 56 Q24 50 30 55 M17 44 Q24 38 31 43 M18 32 Q24 27 30 31"
              fill="none"
              stroke="#2a353d"
              strokeWidth="1.3"
              opacity="0.55"
            />
          )}
          {spec.style === 'royal' && (
            <line x1="24" y1="24" x2="24" y2="62" stroke="#d9a441" strokeWidth="2.2" />
          )}
        </>
      )}

      {/* Crossguard */}
      <rect
        x={spec.style === 'royal' ? 9 : 13}
        y="64"
        width={spec.style === 'royal' ? 30 : 22}
        height="6"
        rx="3"
        fill={spec.guardColor}
        stroke="#131c22"
        strokeWidth="1.5"
      />

      {/* Handle */}
      {spec.style === 'kunai' ? (
        <>
          <rect x="19" y="70" width="10" height="32" rx="3" fill={spec.handleColor} stroke="#131c22" strokeWidth="1.4" />
          <path d="M19 76 L29 80 M19 84 L29 88 M19 92 L29 96" stroke={spec.handleAccent} strokeWidth="2" />
          <circle cx="24" cy="110" r="7.5" fill="none" stroke={spec.handleAccent} strokeWidth="3.2" />
        </>
      ) : (
        <>
          <path
            d="M18 70 L30 70 Q32 92 31 112 Q24 120 17 112 Q16 92 18 70 Z"
            fill={spec.handleColor}
            stroke="#131c22"
            strokeWidth="1.5"
          />
          {spec.style === 'tanto' ? (
            <path
              d="M17.5 79 L24 83 L30.5 79 M17.5 89 L24 93 L30.5 89 M17.5 99 L24 103 L30.5 99"
              fill="none"
              stroke={spec.handleAccent}
              strokeWidth="2.2"
            />
          ) : (
            <>
              <circle cx="24" cy="82" r="2.2" fill={spec.handleAccent} />
              <circle cx="24" cy="96" r="2.2" fill={spec.handleAccent} />
              <circle cx="24" cy="108" r="1.9" fill={spec.handleAccent} />
            </>
          )}
        </>
      )}
    </svg>
  );
}

/** Custom SVG Title Emblem for the live Title Screen. */
export function TitleLockupSvg() {
  return (
    <svg
      viewBox="0 0 420 112"
      className="w-[310px] sm:w-[400px] h-auto select-none drop-shadow-[0_10px_24px_rgba(0,0,0,0.65)]"
      role="img"
      aria-label="Knife Hit"
    >
      {/* Decorative crossed brass accents behind lettering */}
      <g opacity="0.9">
        <line x1="68" y1="88" x2="352" y2="88" stroke="#d9a44b" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
        <polygon points="210,82 216,88 210,94 204,88" fill="#f5b951" />
        <circle cx="62" cy="88" r="2.5" fill="#d9a44b" opacity="0.7" />
        <circle cx="358" cy="88" r="2.5" fill="#d9a44b" opacity="0.7" />
      </g>

      {/* Main stamped title lettering */}
      <text
        x="210"
        y="66"
        textAnchor="middle"
        fontFamily="'Barlow Condensed', Impact, sans-serif"
        fontWeight="800"
        fontSize="74"
        letterSpacing="5"
        fill="#f7f1e3"
        stroke="#0e161c"
        strokeWidth="10"
        paintOrder="stroke fill"
      >
        KNIFE <tspan fill="#f5b951">HIT</tspan>
      </text>
    </svg>
  );
}

export function BossCrownIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M3 18 L4.5 7 L9.5 12 L12 5 L14.5 12 L19.5 7 L21 18 Z"
        fill="#f5b951"
        stroke="#5c3b14"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
