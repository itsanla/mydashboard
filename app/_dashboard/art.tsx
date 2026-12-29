export function HeroArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 132 116" aria-hidden className={className}>
      <ellipse cx="68" cy="108" rx="60" ry="6" fill="#000" opacity=".14" />
      <g transform="rotate(7 76 56)">
        <rect x="40" y="12" width="70" height="92" rx="9" fill="#54485e" />
        <rect x="46" y="22" width="58" height="76" rx="4" fill="#fff" />
        <rect x="60" y="6" width="30" height="14" rx="5" fill="#f8cc5f" />
        {[34, 54, 74].map((y, i) => (
          <g key={y}>
            <rect x="52" y={y} width="12" height="12" rx="3" fill={i < 2 ? "#ceece4" : "#f3f2f8"} />
            {i < 2 && (
              <path d={`M55 ${y + 6}l3 3 5-6`} fill="none" stroke="#2f8f72" strokeWidth="2" />
            )}
            <rect x="70" y={y + 1} width="28" height="4" rx="2" fill="#54485e" opacity=".8" />
            <rect x="70" y={y + 8} width="18" height="3" rx="1.5" fill="#d5c6da" />
          </g>
        ))}
      </g>
      <path d="M40 80h5a9 9 0 0 1 0 18h-5" fill="none" stroke="#fff" strokeWidth="5" />
      <path d="M10 72h32v27a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8z" fill="#fff" />
      <rect x="10" y="82" width="32" height="9" fill="#f8cc5f" />
      <path d="M20 65c-5-6 5-9 0-16M32 65c-5-6 5-9 0-16" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function ProjectArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 221" preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
      <rect width="260" height="221" fill="#ecebea" />
      <path d="M0 160l260-60v121H0z" fill="#f7f6f5" />
      <ellipse cx="134" cy="158" rx="104" ry="8" fill="#000" opacity=".1" />
      <g transform="rotate(-5 130 90)">
        <rect x="42" y="26" width="176" height="122" rx="12" fill="#54485e" />
        <rect x="50" y="44" width="160" height="96" rx="5" fill="#fff" />
        <circle cx="57" cy="35" r="3" fill="#f87c7e" />
        <circle cx="68" cy="35" r="3" fill="#f8cc5f" />
        <circle cx="79" cy="35" r="3" fill="#ceece4" />
        {[58, 110, 162].map((x) => (
          <rect key={x} x={x} y="52" width="44" height="80" rx="5" fill="#f3f2f8" />
        ))}
        <rect x="62" y="58" width="36" height="22" rx="4" fill="#f87c7e" />
        <rect x="62" y="85" width="36" height="16" rx="4" fill="#ddacaf" />
        <rect x="114" y="58" width="36" height="16" rx="4" fill="#f8cc5f" />
        <rect x="114" y="79" width="36" height="28" rx="4" fill="#d5c6da" />
        <rect x="166" y="58" width="36" height="20" rx="4" fill="#ceece4" />
      </g>
    </svg>
  );
}
