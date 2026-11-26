// A voice-like waveform: bar heights follow a deterministic speech-ish envelope.
const N = 56;
const bars = Array.from({ length: N }, (_, i) => {
  const env = Math.sin((i / N) * Math.PI) ** 0.6;
  const wobble = 0.45 + 0.55 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.43));
  return Math.max(0.08, env * wobble);
});

export default function Waveform({ live = true, height = 120, color = "#ffffff", className = "" }) {
  const w = 6, gap = 5, W = N * (w + gap);
  return (
    <svg className={`wave ${live ? "live" : ""} ${className}`} viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      {bars.map((b, i) => {
        const h = b * height;
        return (
          <rect key={i} x={i * (w + gap)} y={(height - h) / 2} width={w} height={h} rx={w / 2} fill={color}
            style={{ animationDelay: `${(i % 14) * -0.11}s`, transformOrigin: `${i * (w + gap) + w / 2}px ${height / 2}px` }} />
        );
      })}
    </svg>
  );
}
