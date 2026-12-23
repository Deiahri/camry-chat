const MAX_SPEED = 120;
const SWEEP = 240;

function point(speed: number, radius: number) {
  const angle = ((-120 + (speed / MAX_SPEED) * SWEEP - 90) * Math.PI) / 180;
  return {
    x: Number((200 + radius * Math.cos(angle)).toFixed(2)),
    y: Number((200 + radius * Math.sin(angle)).toFixed(2)),
  };
}

const ticks = Array.from({ length: MAX_SPEED / 5 + 1 }, (_, i) => i * 5);

export function Gauge() {
  return (
    <svg viewBox="0 0 400 400" className="w-full" role="img" aria-label="Speedometer at 0 mph">
      <circle cx="200" cy="200" r="196" className="fill-cloth" />
      <circle cx="200" cy="200" r="186" className="fill-pearl-deep" />
      {ticks.map((speed) => {
        const major = speed % 20 === 0;
        const outer = point(speed, 172);
        const inner = point(speed, major ? 148 : speed % 10 === 0 ? 156 : 163);
        return (
          <line
            key={speed}
            x1={outer.x}
            y1={outer.y}
            x2={inner.x}
            y2={inner.y}
            className="stroke-paper"
            strokeWidth={major ? 5 : 2}
          />
        );
      })}
      {ticks
        .filter((speed) => speed % 20 === 0)
        .map((speed) => {
          const { x, y } = point(speed, 122);
          return (
            <text
              key={speed}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              className="fill-paper font-dash text-[26px] font-semibold"
            >
              {speed}
            </text>
          );
        })}
      <text
        x="200"
        y="140"
        textAnchor="middle"
        className="fill-cloth font-dash text-[17px] font-medium"
      >
        mph
      </text>
      <g className="needle">
        <polygon points="195,215 205,215 202,48 198,48" className="fill-signal" />
      </g>
      <circle cx="200" cy="200" r="17" className="fill-ink" />
    </svg>
  );
}
