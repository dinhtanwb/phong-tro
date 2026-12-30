import { StrokeIcon } from "../../icons";

/** Tiện ích chỉ có tên, nên chọn hình theo chữ trong tên. Tên lạ thì dùng dấu tích. */
const ICONS: readonly [RegExp, string][] = [
  [/wifi|internet/i, "M4 10a12 12 0 0 1 16 0M7 13.5a7.5 7.5 0 0 1 10 0M10 17a3 3 0 0 1 4 0M12 20h.01"],
  [/máy lạnh|điều hòa/i, "M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"],
  [/vệ sinh|toilet/i, "M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-2ZM6 12V6a2.5 2.5 0 0 1 5 0M8 19v2M16 19v2"],
  [/gác/i, "M4 20h4v-4h4v-4h4V8h4V4"],
  [/máy giặt/i, "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM8 6.5h.01M11 6.5h.01M12 18a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"],
  [/xe/i, "M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 16l3-6h6l3 6M14 6h2l2 4M9 10l3 6h6"],
  [/giờ giấc/i, "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3.5 2"],
  [/bếp/i, "M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-7ZM3 12.5h2M19 12.5h2M9 7V4M12 7V3M15 7V4"],
];

export const amenityPath = (name: string) => ICONS.find(([pattern]) => pattern.test(name))?.[1] ?? "m5 12.5 4.5 4.5L19 7.5";

export const AmenityIcon = ({ name }: { name: string }) => <StrokeIcon path={amenityPath(name)} className="size-5" />;
