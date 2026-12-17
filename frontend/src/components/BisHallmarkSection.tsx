export default function BisHallmarkSection() {
  return (
    <section
      className="w-full bg-white px-4 py-8 sm:py-10"
      aria-label="Bureau of Indian Standards"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-center">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1000 765"
          className="w-[45%] sm:w-[35%] md:w-[25%] h-auto"
          preserveAspectRatio="xMidYMid meet"
          style={{ display: "block", maxWidth: "100%" }}
          role="img"
          aria-labelledby="bis-logo-title"
        >
          <title id="bis-logo-title">
            Bureau of Indian Standards Logo
          </title>

          <g
            fill="#C6A46C"
            transform="translate(100 76.5) scale(0.8)"
          >
            {/* Outer rounded triangle */}
            <path
              fillRule="evenodd"
              d="
                M 468.18,63.82
                A 45,45 0 0 1 531.82,63.82
                L 898.99,430.99
                A 58,58 0 0 1 857.98,530
                L 602,530
                L 500,428
                L 398,530
                L 142.02,530
                A 58,58 0 0 1 101.01,430.99
                Z
                M 487.27,188.73
                L 288.97,387.03
                A 24,24 0 0 0 305.94,428
                L 694.06,428
                A 24,24 0 0 0 711.03,387.03
                L 512.73,188.73
                A 18,18 0 0 0 487.27,188.73
                Z
              "
            />

            {/* Center circle */}
            <circle cx="500" cy="353" r="68" />

            {/* Bottom cradle ribbon */}
            <path
              d="
                M 70,552
                C 96,578 122,614 148,614
                L 852,614
                C 878,614 904,578 930,552
                C 906,602 892,648 868,648
                L 132,648
                C 108,648 94,602 70,552
                Z
              "
            />

            {/* Devanagari motto */}
            <text
              x="0"
              y="0"
              transform="translate(500, 592) scale(1.55, 1)"
              textAnchor="middle"
              fontFamily="'Noto Sans Devanagari', 'Nirmala UI', 'Mangal', sans-serif"
              fontSize="54"
              fontWeight="500"
            >
              मानकः पथप्रदर्शकः
            </text>

            {/* English title */}
            <text
              x="0"
              y="0"
              transform="translate(500, 718) scale(0.78, 1)"
              textAnchor="middle"
              fontFamily="'Arial Narrow', 'Roboto Condensed', 'Helvetica Neue', Arial, sans-serif"
              fontSize="76"
              fontWeight="700"
              textLength="790"
              lengthAdjust="spacingAndGlyphs"
            >
              Bureau of Indian Standards
            </text>
          </g>
        </svg>
      </div>
    </section>
  );
}
