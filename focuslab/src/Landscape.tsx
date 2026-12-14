// Decorative panorama scales independently from the editable content.
export function Landscape() {
  return (
    <svg
      className="scene"
      aria-hidden
      viewBox="0 0 860 200"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="fade">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".52" stopColor="white" />
        </linearGradient>
        <mask id="mist">
          <rect width="860" height="200" fill="url(#fade)" />
        </mask>
        <path
          id="pine"
          d="M0 0l-5 14 2-1-5 11 4-2-7 14 5-2-8 14h28L6 34l5 2-7-14 4 2-5-11 2 1Z"
        />
      </defs>
      <g mask="url(#mist)">
        <circle cx="580" cy="82" r="50" fill="#fff4c6" />
        <path
          fill="#b8d7c3"
          d="M0 113L160 50 270 82 340 58 375 61 460 92 528 75 607 103 720 54 810 72 860 52V200H0Z"
        />
        <path
          fill="#8fbeaa"
          d="M0 120L240 93 310 99 414 77 447 81 534 112 600 123 700 90 760 80 860 33V200H0Z"
        />
        <path
          fill="#599a89"
          d="M0 168Q245 84 398 120T604 141Q780 77 860 89V200H0Z"
        />
        <path fill="#c6e1ce" d="M272 139H860V200H250Z" />
        <path
          stroke="#faf7d8"
          strokeWidth="2"
          d="M552 145h56m-48 5h40m-33 6h48m-63 7h42m-25 7h21"
        />
        <path fill="#438579" d="M0 134Q362 102 536 161L282 200H0Z" />
        {[0, 1].map((layer) => (
          <g key={layer} fill={layer ? "#164d47" : "#286b60"}>
            {Array.from({ length: 86 }, (_, i) => {
              const x = i * 11;
              const y =
                185 -
                (x - 600) ** 2 * (x < 600 ? 0.00034 : 0.0012) +
                layer * 26;
              const scale =
                (0.24 + (Math.sin(i * 235) + 1) * 0.26) *
                (layer + 1) *
                (0.45 + Math.abs(x - 590) / (x < 600 ? 480 : 210));
              return (
                <use
                  key={i}
                  href="#pine"
                  transform={`translate(${x} ${y - 44 * scale}) scale(${scale})`}
                />
              );
            })}
            <path
              d={`M0 ${63 + layer * 26} Q300 ${185 + layer * 26} 600 ${185 + layer * 26} Q730 ${185 + layer * 26} 860 ${104 + layer * 26}V230H0Z`}
            />
          </g>
        ))}
        <path
          fill="none"
          stroke="#375d54"
          strokeWidth="2"
          strokeLinecap="round"
          d="M452 44q7-1 10 5 3-7 10-8m16-13q5-1 8 4 2-5 7-6m-5 32q4-1 7 3 2-5 7-6"
        />
      </g>
    </svg>
  );
}
