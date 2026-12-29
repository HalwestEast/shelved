// Thin line icons on a 16 by 16 grid. Dots are drawn as very short lines.
const PATHS = {
  shelf: "M2.5 13.5h11M3 3h2.5v10.5H3zM5.5 4.5H8v9H5.5zM9.4 4.6l2-.6 2.5 9-2 .5z",
  grid: "M3 3h4v4H3zM9 3h4v4H9zM3 9h4v4H3zM9 9h4v4H9z",
  list: "M2.5 4h11M2.5 8h11M2.5 12h11",
  grip: "M6 4h.01M10 4h.01M6 8h.01M10 8h.01M6 12h.01M10 12h.01",
  trash: "M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5 5 13h6l.5-8.5M7 7v3.5M9 7v3.5",
  chevron: "m4 6.5 4 4 4-4",
  plus: "M8 3v10M3 8h10",
  back: "M13 8H3M7 4 3 8l4 4",
  share: "M8 10V2M5 4.8 8 2l3 2.8M5 7H3.5v6.5h9V7H11",
  soundOn: "M2.5 6.5v3h2L8 12V4L4.5 6.5zM10.5 6a3 3 0 0 1 0 4M12.2 4.2a5.5 5.5 0 0 1 0 7.6",
  soundOff: "M2.5 6.5v3h2L8 12V4L4.5 6.5zM10.5 6.5l3 3M13.5 6.5l-3 3",
};

export function Icon({
  name,
  className = "",
}: {
  name: keyof typeof PATHS;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "grip" ? 1.75 : 1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
