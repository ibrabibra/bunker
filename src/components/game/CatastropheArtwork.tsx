'use client';

import { cn } from '@/lib/utils';

interface CatastropheArtworkProps {
  catastropheId?: string;
  className?: string;
}

/**
 * Уникальные художественные сцены для каждой из 16 катастроф.
 */
export function CatastropheArtwork({
  catastropheId = 'nuclear-winter',
  className,
}: CatastropheArtworkProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border border-slate-200/80 bg-slate-900 shadow-sm',
        className
      )}
    >
      {catastropheId === 'nuclear-winter' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="nw-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="65%" stopColor="#64748b" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
          </defs>
          <rect width="160" height="100" fill="url(#nw-sky)" />
          <path d="M72 78 L75 46 L62 42 Q80 20 98 42 L85 46 L88 78 Z" fill="#f59e0b" opacity="0.85" />
          <ellipse cx="80" cy="36" rx="22" ry="11" fill="#fbbf24" opacity="0.7" />
          <path d="M0 78 Q40 68 80 76 T160 72 L160 100 L0 100 Z" fill="#e2e8f0" />
          <circle cx="28" cy="24" r="1.5" fill="#fff" opacity="0.8" />
          <circle cx="122" cy="18" r="1.5" fill="#fff" opacity="0.7" />
          <circle cx="140" cy="45" r="1.2" fill="#fff" opacity="0.6" />
          <circle cx="44" cy="52" r="1.2" fill="#fff" opacity="0.7" />
        </svg>
      )}

      {catastropheId === 'spore-pandemic' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="160" height="100" fill="#1a2e1a" />
          <circle cx="40" cy="35" r="22" fill="#65a30d" opacity="0.25" />
          <circle cx="120" cy="60" r="28" fill="#84cc16" opacity="0.2" />
          <path d="M0 82 Q35 66 70 80 T160 74 L160 100 L0 100 Z" fill="#365314" />
          <circle cx="45" cy="48" r="7" fill="#a3e635" />
          <circle cx="95" cy="30" r="5" fill="#bef264" />
          <circle cx="125" cy="52" r="9" fill="#84cc16" />
          <circle cx="72" cy="62" r="4" fill="#d9f99d" />
        </svg>
      )}

      {catastropheId === 'solar-flare' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sf-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c2d12" />
              <stop offset="60%" stopColor="#ea580c" />
              <stop offset="100%" stopColor="#fde047" />
            </linearGradient>
          </defs>
          <rect width="160" height="100" fill="url(#sf-sky)" />
          <circle cx="80" cy="48" r="34" fill="#fef08a" opacity="0.9" />
          <circle cx="80" cy="48" r="44" fill="#fb923c" opacity="0.3" />
          <path d="M0 80 L45 72 L90 79 L160 70 L160 100 L0 100 Z" fill="#431407" />
        </svg>
      )}

      {catastropheId === 'ai-uprising' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="160" height="100" fill="#0f172a" />
          <path d="M0 80 L25 50 L45 50 L50 80 Z" fill="#1e293b" />
          <path d="M110 80 L120 42 L145 42 L155 80 Z" fill="#1e293b" />
          <circle cx="52" cy="34" r="6" fill="#334155" stroke="#ef4444" strokeWidth="1.5" />
          <circle cx="52" cy="34" r="2" fill="#ef4444" />
          <circle cx="105" cy="26" r="7" fill="#334155" stroke="#ef4444" strokeWidth="1.5" />
          <circle cx="105" cy="26" r="2.5" fill="#ef4444" />
          <line x1="52" y1="34" x2="30" y2="85" stroke="#ef4444" strokeWidth="1.5" opacity="0.5" />
          <line x1="105" y1="26" x2="128" y2="85" stroke="#ef4444" strokeWidth="1.5" opacity="0.5" />
        </svg>
      )}

      {catastropheId === 'supervolcano' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="160" height="100" fill="#292524" />
          <path d="M25 100 L65 44 L95 44 L135 100 Z" fill="#44403c" />
          <path d="M68 44 Q80 15 92 44 L86 65 L74 65 Z" fill="#ef4444" />
          <ellipse cx="80" cy="24" rx="35" ry="14" fill="#78716c" opacity="0.7" />
          <circle cx="60" cy="28" r="2" fill="#fb923c" />
          <circle cx="100" cy="32" r="2.5" fill="#fbbf24" />
        </svg>
      )}

      {catastropheId === 'ocean-rise' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="oc-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0891b2" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="160" height="100" fill="url(#oc-bg)" />
          <path d="M0 24 Q40 16 80 24 T160 22 L160 0 L0 0 Z" fill="#67e8f9" opacity="0.35" />
          <rect x="52" y="54" width="56" height="28" rx="14" fill="#334155" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="70" cy="68" r="5" fill="#fef08a" />
          <circle cx="90" cy="68" r="5" fill="#fef08a" />
        </svg>
      )}

      {catastropheId === 'asteroid-impact' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="160" height="100" fill="#1c1917" />
          <path d="M125 14 L68 58 L78 66 L138 22 Z" fill="#f97316" opacity="0.8" />
          <circle cx="70" cy="60" r="14" fill="#a8a29e" />
          <circle cx="70" cy="60" r="18" fill="#fbbf24" opacity="0.25" />
          <path d="M0 84 Q80 72 160 86 L160 100 L0 100 Z" fill="#292524" />
        </svg>
      )}

      {catastropheId === 'grey-goo' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="160" height="100" fill="#334155" />
          <circle cx="35" cy="70" r="25" fill="#94a3b8" opacity="0.5" />
          <circle cx="80" cy="75" r="30" fill="#cbd5e1" opacity="0.6" />
          <circle cx="128" cy="68" r="24" fill="#64748b" opacity="0.7" />
          <circle cx="55" cy="40" r="3" fill="#e2e8f0" />
          <circle cx="105" cy="34" r="4" fill="#e2e8f0" />
          <circle cx="82" cy="25" r="2.5" fill="#38bdf8" />
        </svg>
      )}

      {catastropheId === 'oxygen-drop' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="160" height="100" fill="#134e4a" />
          <path d="M0 68 Q40 54 80 68 T160 64 L160 100 L0 100 Z" fill="#0f766e" />
          <circle cx="48" cy="38" r="12" fill="#2dd4bf" opacity="0.3" />
          <circle cx="108" cy="44" r="16" fill="#5eead4" opacity="0.25" />
          <text x="80" y="54" textAnchor="middle" fill="#ccfbf1" fontSize="18" fontWeight="bold" fontFamily="monospace">
            O₂ 11%
          </text>
        </svg>
      )}

      {catastropheId === 'magnetic-flip' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="160" height="100" fill="#2e1065" />
          <path d="M0 40 Q40 10 80 35 T160 25" stroke="#a855f7" strokeWidth="4" fill="none" opacity="0.7" />
          <path d="M0 55 Q45 25 85 50 T160 40" stroke="#38bdf8" strokeWidth="3" fill="none" opacity="0.6" />
          <path d="M0 84 L160 84 L160 100 L0 100 Z" fill="#1e1b4b" />
        </svg>
      )}

      {catastropheId === 'zombie-rabies' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="160" height="100" fill="#450a0a" />
          <circle cx="80" cy="50" r="28" fill="#991b1b" opacity="0.6" />
          <path d="M62 50 L98 50 M80 32 L80 68" stroke="#fecaca" strokeWidth="5" strokeLinecap="round" />
          <circle cx="80" cy="50" r="24" stroke="#fca5a5" strokeWidth="2" fill="none" strokeDasharray="6 4" />
        </svg>
      )}

      {catastropheId === 'eternal-drought' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="ed-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
          </defs>
          <rect width="160" height="100" fill="url(#ed-sky)" />
          <circle cx="120" cy="28" r="14" fill="#fef9c3" />
          <path d="M0 72 Q45 58 95 72 T160 66 L160 100 L0 100 Z" fill="#92400e" />
        </svg>
      )}

      {catastropheId === 'alien-terraform' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="160" height="100" fill="#3b0764" />
          <ellipse cx="80" cy="24" rx="28" ry="8" fill="#e879f9" opacity="0.8" />
          <path d="M68 28 L52 90 L108 90 L92 28 Z" fill="#a855f7" opacity="0.28" />
          <path d="M0 84 Q80 74 160 84 L160 100 L0 100 Z" fill="#1e1b4b" />
        </svg>
      )}

      {catastropheId === 'emp-collapse' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="160" height="100" fill="#18181b" />
          <path d="M88 18 L66 52 L82 52 L72 84 L100 44 L83 44 Z" fill="#facc15" />
          <circle cx="80" cy="50" r="32" stroke="#52525b" strokeWidth="1.5" fill="none" strokeDasharray="4 4" />
        </svg>
      )}

      {catastropheId === 'deep-freeze' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="df-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="100%" stopColor="#bae6fd" />
            </linearGradient>
          </defs>
          <rect width="160" height="100" fill="url(#df-bg)" />
          <path d="M0 78 L30 48 L55 70 L85 38 L120 72 L145 50 L160 68 L160 100 L0 100 Z" fill="#e0f2fe" />
        </svg>
      )}

      {catastropheId === 'prion-collapse' && (
        <svg viewBox="0 0 160 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="160" height="100" fill="#064e3b" />
          <path d="M40 50 Q60 22 80 50 T120 50" stroke="#34d399" strokeWidth="4" fill="none" />
          <path d="M40 56 Q60 84 80 56 T120 56" stroke="#a7f3d0" strokeWidth="3" fill="none" />
          <circle cx="80" cy="53" r="6" fill="#fbbf24" />
        </svg>
      )}
    </div>
  );
}
