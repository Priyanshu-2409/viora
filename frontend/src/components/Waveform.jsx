// A voice-like waveform: bar heights follow a deterministic speech-ish envelope.
const N = 56;
const bars = Array.from({ length: N }, (_, i) => {
  const env = Math.sin((i / N) * Math.PI) ** 0.6;
  const wobble = 0.45 + 0.55 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.43));
  return Math.max(0.08, env * wobble);
});

export default function Waveform({ live = true, height = 120, className = "" }) {
  const w = 6, gap = 5, W = N * (w + gap);
  return (
    <svg className={`wave ${live ? "live" : ""} ${className}`} viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="wg" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset=".5" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#c4b5fd" />
        </linearGradient>
      </defs>
      {bars.map((b, i) => {
        const h = b * height;
        return (
          <rect
            key={i}
            x={i * (w + gap)}
            y={(height - h) / 2}
            width={w}
            height={h}
            rx={w / 2}
            fill="url(#wg)"
            style={{ animationDelay: `${(i % 14) * -0.11}s`, transformOrigin: `${i * (w + gap) + w / 2}px ${height / 2}px` }}
          />
        );
      })}
    </svg>
  );
}
