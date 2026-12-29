export function Artwork() {
  return (
    <svg className="art" viewBox="0 0 352 222" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="blue" x2="1" y2="1">
          <stop stopColor="#5187ff" />
          <stop offset=".55" stopColor="#2358ec" />
          <stop offset="1" stopColor="#1633a8" />
        </linearGradient>
        <filter id="paper" x="-40%" y="-50%" width="180%" height="210%">
          <feDropShadow
            dx="1"
            dy="8"
            stdDeviation="8"
            floodColor="#183569"
            floodOpacity=".2"
          />
        </filter>
        <clipPath id="edge">
          <rect width="191" height="112" rx="10" />
        </clipPath>
        <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="7" r="1.4" fill="#b8cff9" />
        </pattern>
        <radialGradient id="fade">
          <stop offset=".43" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="dotmask">
          <ellipse cx="176" cy="111" rx="176" ry="110" fill="url(#fade)" />
        </mask>
      </defs>
      <rect width="352" height="222" fill="url(#dots)" mask="url(#dotmask)" />
      <g transform="translate(67 58) rotate(-14 96 56)" filter="url(#paper)">
        <rect width="191" height="112" rx="10" fill="#fff" stroke="#cddaf5" />
        <circle cx="35" cy="33" r="17" fill="#e2edff" />
        <circle cx="35" cy="29" r="6" fill="#8aaef6" />
        <path d="M24 44Q35 25 46 44Q35 55 24 44" fill="#8aaef6" />
        <path
          d="M64 27h72"
          stroke="#698bcc"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M64 39h48M18 72h68M18 84h93"
          stroke="#bccef0"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      <g transform="translate(105 69) rotate(10 96 56)" filter="url(#paper)">
        <rect width="191" height="112" rx="10" fill="url(#blue)" />
        <g clipPath="url(#edge)">
          {Array.from({ length: 23 }, (_, i) => (
            <path
              key={i}
              d={
                "M" +
                (44 + i * 5) +
                " 125 C 149 " +
                (56 + i * 3) +
                " 116 " +
                (72 - i * 4) +
                " 208 " +
                (-20 + i * 4)
              }
              stroke="#98d8ff"
              strokeWidth="1"
              opacity=".57"
            />
          ))}
        </g>
        <g transform="translate(34 31)" stroke="white" strokeWidth="3.4">
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              transform={"rotate(" + i * 45 + ")"}
              d="M0 -15 L0 -6 L5 -1"
            />
          ))}
        </g>
        <path
          d="M21 73h79"
          stroke="white"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M21 86h48"
          stroke="#adcaff"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M43 57V40q0-8 8-8h17m216 0h17q8 0 8 8v17M43 165v17q0 8 8 8h17m216 0h17q8 0 8-8v-17"
        stroke="#3770f7"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
