/** Một phần tử của Overpass API, chỉ gồm các trường được dùng. */
export type OsmElement = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
  geometry?: { lat: number; lon: number }[];
  bounds?: { minlat: number; minlon: number; maxlat: number; maxlon: number };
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

const segmentKey = ([x1, y1, x2, y2]: Segment) => (x1 < x2 || (x1 === x2 && y1 < y2) ? [x1, y1, x2, y2] : [x2, y2, x1, y1]).join();

/** Ranh giới của khu vực mà bản đồ chưa vẽ: cạnh chung của hai khu vực triệt tiêu nhau, cạnh còn lẻ trong khung là viền của phần trống. */
export function gapBoundary(name: string, around: Boundary[], box: { south: number; west: number; north: number; east: number }): Boundary {
  const odd = new Map<string, Segment>();
  for (const segment of around.flatMap(({ segments }) => segments)) {
    const key = segmentKey(segment);
    if (!odd.delete(key)) odd.set(key, segment);
  }
  const isInBox = (x: number, y: number) => x >= box.west && x <= box.east && y >= box.south && y <= box.north;
  return { name, segments: [...odd.values()].filter(([x1, y1, x2, y2]) => isInBox(x1, y1) && isInBox(x2, y2)) };
}

export type LatLon = { lat: number; lon: number };
const METERS_PER_DEGREE = 111_320;

/** Khoảng cách từ một điểm tới một đường gấp khúc, tính bằng mét. */
export function metersToLine(point: LatLon, line: LatLon[]): number {
  const scale = Math.cos((point.lat * Math.PI) / 180);
  const local = line.map(({ lat, lon }) => [(lon - point.lon) * scale * METERS_PER_DEGREE, (lat - point.lat) * METERS_PER_DEGREE] as const);
  let best = Infinity;
  for (let i = 1; i < local.length; i++) {
    const [[x1, y1], [x2, y2]] = [local[i - 1]!, local[i]!];
    const [dx, dy] = [x2 - x1, y2 - y1];
    const t = Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x1 + t * dx, y1 + t * dy));
  }
  return best;
}

/** Các điểm trên viền khuôn viên, cách nhau không quá khoảng 15 m. Trường chỉ là một điểm trên bản đồ thì trả về điểm đó. */
export function outlineOf({ geometry, members = [], lat, lon }: OsmElement): LatLon[] {
  const lines = geometry ? [geometry] : members.flatMap((member) => (member.geometry ? [member.geometry] : []));
  const points = lines.flatMap((line) =>
    line.flatMap((from, i) => {
      const to = line[i + 1];
      if (!to) return [from];
      const steps = Math.ceil((Math.hypot(to.lat - from.lat, to.lon - from.lon) * METERS_PER_DEGREE) / 15) || 1;
      return Array.from({ length: steps }, (_, k) => ({ lat: from.lat + ((to.lat - from.lat) * k) / steps, lon: from.lon + ((to.lon - from.lon) * k) / steps }));
    }),
  );
  if (points.length > 0) return points;
  return lat !== undefined && lon !== undefined ? [{ lat, lon }] : [];
}
