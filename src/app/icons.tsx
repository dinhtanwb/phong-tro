/** Biểu tượng nét mảnh dùng chung. Chỉ để trang trí, chữ bên cạnh mới mang nghĩa. */
const PATHS = {
  pin: "M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  area: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  bed: "M3 19v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 16h18M5 11V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M9 11V9h6v2",
  home: "m4 11 8-7 8 7M6 9.5V20h12V9.5M10 20v-6h4v6",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6.5 6.5 0 0 1 3.5 5.5",
  wallet: "M4 7h15a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11v3M16 13.5h.01",
  phone: "M6.5 4h3l1.5 4.5-2 1.5a11 11 0 0 0 5 5l1.5-2L20 14.5v3a2.5 2.5 0 0 1-2.7 2.5A15.5 15.5 0 0 1 4 6.7 2.5 2.5 0 0 1 6.5 4Z",
  search: "M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20.5 20.5l-5-5",
  heart: "M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z",
  building: "M5 21V4h9v17M14 9h5v12M3 21h18M8 8h3M8 12h3M8 16h3",
  bunk: "M4 3v18M20 3v18M4 9h16M4 17h16M7 6h4M7 14h4",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  map: "M9 5 3 7.5v12L9 17l6 2.5 6-2.5V5l-6 2.5L9 5ZM9 5v12M15 7.5v12",
  down: "m7 10 5 5 5-5",
  filter: "M4 6h16M7 12h10M10 18h4",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  check: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12.2l2.8 2.8L16 9.5",
  compare: "M4 5h6v14H4zM14 5h6v14h-6z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5a7.5 7.5 0 0 1 15 0",
  flag: "M6 21V4M6 5h11l-2 4 2 4H6",
  chart: "M4 20h16M7 16v-5M12 16V6M17 16v-8",
  pulse: "M3 12h4l3-7 4 14 3-7h4",
  alert: "m12 4 9 16H3L12 4ZM12 10v4.5M12 17.2h.01",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V12l3 2",
  shield: "M12 3.5 5 6v5.5c0 4.3 2.9 7.7 7 9 4.1-1.3 7-4.7 7-9V6l-7-2.5ZM12 8.5v4M12 15.7h.01",
} as const;

export type IconName = keyof typeof PATHS;

export const Icon = ({ name, className = "size-4" }: { name: IconName; className?: string }) => <StrokeIcon path={PATHS[name]} className={className} />;

export const StrokeIcon = ({ path, className }: { path: string; className: string }) => (
  <svg aria-hidden viewBox="0 0 24 24" className={`shrink-0 fill-none stroke-current stroke-[1.75] ${className}`}><path strokeLinecap="round" strokeLinejoin="round" d={path} /></svg>
);
