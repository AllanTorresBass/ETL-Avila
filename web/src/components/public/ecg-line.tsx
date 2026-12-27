export function EcgLine({ className = "", stroke = "#6CC24A" }: { className?: string; stroke?: string }) {
  return (
    <svg
      viewBox="0 0 1200 60"
      preserveAspectRatio="none"
      className={`pub-ecg block h-10 w-full ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M0 30 H430 L450 30 L470 8 L495 52 L520 14 L540 30 H1200"
        pathLength={100}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
