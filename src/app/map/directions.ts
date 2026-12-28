import type { Point } from "@/core/geo";

/** Mở Google Maps chỉ đường từ chỗ người dùng tới phòng. Trên điện thoại sẽ mở ứng dụng nếu có cài. */
export const directionsUrl = ({ latitude, longitude }: Point) =>
  `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", destination: `${latitude},${longitude}` })}`;
