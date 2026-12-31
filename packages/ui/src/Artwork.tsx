export function Artwork({ badge = false }: { badge?: boolean }) {
  return (
    <svg className="art" viewBox="0 0 440 330" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="stock" x1="0" x2="1" y1="0" y2="0.7">
          <stop stopColor="#437aff" />
          <stop offset=".55" stopColor="#1c50e6" />
          <stop offset="1" stopColor="#1033ad" />
        </linearGradient>
        <filter id="paper" x="-40%" y="-60%" width="180%" height="250%">
          <feDropShadow
            dx="0"
            dy="11"
            stdDeviation="11"
            floodColor="#193e89"
            floodOpacity=".19"
          />
          <feDropShadow
            dx="1"
            dy="2"
            stdDeviation="1.4"
            floodColor="#0d2f80"
            floodOpacity=".12"
          />
        </filter>
        <clipPath id="stock-edge">
          <rect width="264" height="154" rx="12" />
        </clipPath>
        <pattern
          id="stock-type"
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r=".58" fill="#fff" opacity=".2" />
        </pattern>
      </defs>
      <path
        d="M33 98V61q0-13 13-13h37m274 0h37q13 0 13 13v37M33 232v37q0 13 13 13h37m274 0h37q13 0 13-13v-37"
        stroke="#6889ed"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {badge ? (
        <g transform="translate(124 39) rotate(5 96 126)" filter="url(#paper)">
          <rect width="192" height="252" rx="14" fill="white" />
          <path d="M0 14Q0 0 14 0H178Q192 0 192 14V53H0Z" fill="url(#stock)" />
          <rect x="67" y="15" width="58" height="10" rx="5" fill="#d7e4ff" />
          <rect x="84" y="-30" width="24" height="52" rx="6" fill="#153780" />
          <circle cx="96" cy="101" r="39" fill="#e4edff" />
          <circle cx="96" cy="93" r="13" fill="#6e91dc" />
          <path
            d="M70 129C73 103 119 103 122 129Q96 151 70 129"
            fill="#6e91dc"
          />
          <path
            d="M48 162h96"
            stroke="#204588"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M62 181h68"
            stroke="#9eb3dd"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M37 222h118"
            stroke="#274983"
            strokeWidth="21"
            strokeDasharray="2 3 1 2 4 3 2 2"
          />
        </g>
      ) : (
        <>
          <g
            transform="translate(62 64) rotate(-12 132 77)"
            filter="url(#paper)"
          >
            <rect width="264" height="154" rx="12" fill="#fff" />
            <circle cx="43" cy="41" r="22" fill="#e1ecff" />
            <circle cx="43" cy="36" r="7" fill="#7294de" />
            <path d="M29 57C30 42 56 42 57 57Q43 68 29 57" fill="#7294de" />
            <path
              d="M80 35h100"
              stroke="#3d5e9c"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d="M80 52h60M24 100h130m-130 17h88"
              stroke="#c0cef0"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </g>
          <g
            transform="translate(109 111) rotate(10 132 77)"
            filter="url(#paper)"
          >
            <rect width="264" height="154" rx="12" fill="url(#stock)" />
            <g clipPath="url(#stock-edge)">
              <rect width="264" height="154" fill="url(#stock-type)" />
              {Array.from({ length: 42 }, (_, i) => (
                <path
                  key={i}
                  d={`M${18 + i * 4} 174 C${216 - i * 1.5} ${151 - i * 2.9} ${153 + i * 2.5} ${100 + i * 2} ${195 + i * 4} -18`}
                  stroke={i % 4 === 0 ? "#9eefff" : "#b1caff"}
                  strokeWidth=".96"
                  opacity={0.38 + i * 0.009}
                />
              ))}
            </g>
            <g
              transform="translate(25 25)"
              stroke="white"
              strokeLinecap="round"
              strokeWidth="4"
            >
              <path d="M0 2h29M14.5 2v27M3 11h23" />
            </g>
            <text
              x="23"
              y="126"
              fill="white"
              fontSize="26"
              fontWeight="800"
              letterSpacing="-.8"
            >
              Taaruf
            </text>
          </g>
        </>
      )}
    </svg>
  );
}
