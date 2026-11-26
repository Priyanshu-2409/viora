// Soft CSS clouds: clusters of blurred white ellipses along the bottom of a sky panel.
const PUFFS = [
  [-4, 82, 26, 16], [8, 90, 30, 14], [14, 76, 18, 12], [24, 94, 26, 12], [33, 86, 16, 10],
  [44, 96, 24, 10], [55, 88, 20, 12], [64, 95, 28, 12], [72, 80, 18, 13], [80, 92, 30, 14],
  [90, 78, 22, 16], [100, 88, 26, 18], [3, 60, 12, 7], [96, 58, 12, 8], [50, 70, 10, 5],
];

export default function Clouds({ dense = 1 }) {
  return (
    <div className="clouds" aria-hidden="true">
      {PUFFS.map(([x, y, w, h], i) => (
        <span key={i} style={{ left: `${x}%`, top: `${y}%`, width: `${w * dense}%`, height: `${h * dense * 2.2}%` }} />
      ))}
    </div>
  );
}
