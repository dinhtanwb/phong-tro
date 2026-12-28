/** Một phần tử của Overpass API, chỉ gồm các trường được dùng. */
export type OsmElement = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
  geometry?: { lat: number; lon: number }[];
  members?: { type: string; role: string; geometry?: { lat: number; lon: number }[] }[];
};

type Segment = [x1: number, y1: number, x2: number, y2: number];
export type Boundary = { name: string; segments: Segment[] };

export function toBoundary(relation: OsmElement): Boundary {
  const segments: Segment[] = [];
  for (const { type, geometry = [] } of relation.members ?? []) {
    if (type !== "way") continue;
    for (let i = 1; i < geometry.length; i++) {
      const [a, b] = [geometry[i - 1]!, geometry[i]!];
      segments.push([a.lon, a.lat, b.lon, b.lat]);
    }
  }
  return { name: (relation.tags?.name ?? "").normalize("NFC"), segments };
}

/** Đếm số lần tia ngang cắt ranh giới. Không cần ghép các đoạn thành vòng kín. */
export function contains({ segments }: Boundary, latitude: number, longitude: number): boolean {
  let inside = false;
  for (const [x1, y1, x2, y2] of segments) {
    if (y1 > latitude !== y2 > latitude && longitude < ((x2 - x1) * (latitude - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}
