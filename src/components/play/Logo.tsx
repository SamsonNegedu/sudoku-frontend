import { LOGO_REST, LOGO_STROKE, LOGO_TILES } from './logoShape';

export function Logo() {
  return (
    <svg
      className="dk-logo"
      viewBox="0 0 60 60"
      fill="currentColor"
      stroke="currentColor"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {LOGO_TILES.map(({ x, y }) => (
        <rect
          key={`${x} ${y}`}
          x={x}
          y={y}
          width="18"
          height="18"
          rx="3.5"
          stroke="none"
        />
      ))}
      <path d={LOGO_STROKE} strokeWidth="3" />
      {LOGO_REST.map(d => (
        <path key={d} d={d} strokeWidth="3" opacity="0.35" />
      ))}
    </svg>
  );
}
