export function Journey() {
  return (
    <svg viewBox="0 0 540 460" className="journey" aria-hidden="true">
      <defs>
        <linearGradient id="ink" x2="1" y2="1">
          <stop stopColor="#f56c7c" />
          <stop offset="1" stopColor="#ad2033" />
        </linearGradient>
        <linearGradient id="edge" x2="0" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#ffc8cd" />
        </linearGradient>
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.6" fill="#ffa6ad" />
        </pattern>
      </defs>
      <circle cx="271" cy="224" r="200" fill="#ffe2e5" />
      <circle cx="271" cy="224" r="172" fill="none" stroke="#fff" strokeWidth="2" />
      <path fill="url(#dots)" d="M15 170h110v112H15zM399 40h100v110H399z" />
      <g transform="translate(0,18)">
        {[0, 1, 2].map((n) => (
          <g key={n} transform={'translate(' + (76 + n * 107) + ' ' + (312 - n * 64) + ')'}>
            <path d="M0 0l82 -39 89 39 -82 41z" fill="url(#edge)" />
            <path d={'M0 0l89 41v' + (44 + n * 64) + 'l-89 -41z'} fill="url(#ink)" />
            <path d={'M89 41l82 -41v' + (44 + n * 64) + 'l-82 41z'} fill="#951b30" />
          </g>
        ))}
      </g>
      <g transform="translate(244 33) rotate(9 110 80)">
        <path d="M42 68v54q64 54 133 0V68" fill="#61182a" />
        <path
          d="M0 61l108 -54 111 54 -111 53z"
          fill="url(#ink)"
          stroke="#951b30"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d="M107 60l88 24v54" fill="none" stroke="#fbbf24" strokeWidth="5" />
        <circle cx="107" cy="60" r="8" fill="#fcd34d" />
        <path d="M195 125l-10 31h20z" fill="#fbbf24" />
      </g>
      <path
        d="M48 280Q68 151 191 113m-43 -16 50 13 -25 47"
        fill="none"
        stroke="#da4557"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g transform="translate(442 260)">
        <circle r="39" fill="#da4557" stroke="white" strokeWidth="7" />
        <path d="M-15 0l11 11 21 -23" fill="none" stroke="white" strokeWidth="7" strokeLinecap="round" />
      </g>
      <path
        fill="#fbbf24"
        d="M214 181l8 24 24 8 -24 8 -8 24 -8 -24 -24 -8 24 -8zm-92 -135 5 14 14 5 -14 5 -5 14 -5 -14 -14 -5 14 -5z"
      />
    </svg>
  );
}
