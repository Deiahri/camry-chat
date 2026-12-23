const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export function Odometer({ miles, small = false }: { miles: number; small?: boolean }) {
  const digits = String(miles).padStart(6, "0").split("").map(Number);

  return (
    <div
      role="img"
      aria-label={`${miles.toLocaleString("en-US")} miles`}
      className={`inline-flex gap-px rounded-sm bg-black p-[3px] font-dash font-semibold tabular-nums ${
        small ? "text-lg" : "text-3xl"
      }`}
    >
      {digits.map((digit, i) => (
        <span
          key={i}
          aria-hidden
          className="block h-[1.3em] w-[0.85em] overflow-hidden bg-gradient-to-b from-neutral-900 via-neutral-700 to-neutral-900 text-center text-white"
        >
          <span
            className="block transition-transform duration-700 ease-in-out motion-reduce:transition-none"
            style={{ transform: `translateY(${-digit * 10}%)` }}
          >
            {DIGITS.map((n) => (
              <span key={n} className="block h-[1.3em] leading-[1.3em]">
                {n}
              </span>
            ))}
          </span>
        </span>
      ))}
    </div>
  );
}
