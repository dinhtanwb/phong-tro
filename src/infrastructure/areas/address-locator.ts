import type { AddressLocator } from "../../core/listings/ports";
import { findStreet } from "../../core/listings/streets";
import data from "./hcmc-places.json";

type House = [number: string, latitude: number, longitude: number];
type Street = [name: string, middle: [latitude: number, longitude: number], houses: House[]];

const byWard = new Map(Object.entries(data as unknown as Record<string, Street[]>));

/** Lệch quá mức này thì số nhà gần nhất còn xa hơn điểm giữa đường (đã đo trên dữ liệu thật). */
const MAX_GAP = 50;

/** "Số 12 / 5a" thành "12/5A". null nếu không có số nhà. */
const cleanNumber = (typed: string) => typed.normalize("NFC").replace(/\s*\/\s*/g, "/").match(/(?<![\p{L}\d])\d+\p{L}?(?:\/\d+\p{L}?)*(?!\p{L})/u)?.[0].toUpperCase() ?? null;

/** Đúng số nhà, hoặc số gần nhất. Số chẵn, số lẻ nằm hai bên đường nên ưu tiên cùng bên. Nhà trong hẻm thì lấy theo số đầu hẻm. */
function findHouse(houses: House[], typed: string): House | undefined {
  const number = cleanNumber(typed);
  if (number === null) return undefined;
  const exact = houses.find(([name]) => name === number);
  if (exact) return exact;
  const front = parseInt(number, 10);
  let best: { house: House; score: number } | undefined;
  for (const house of houses) {
    const gap = Math.abs(parseInt(house[0], 10) - front);
    if (gap > MAX_GAP) continue;
    const score = gap + (gap % 2 === 0 ? 0 : 10) + (house[0].includes("/") ? 1 : 0);
    if (!best || score < best.score) best = { house, score };
  }
  return best?.house;
}

/** Tìm trong dữ liệu lưu sẵn, không gửi địa chỉ ra ngoài. Dữ liệu © OpenStreetMap, giấy phép ODbL. Cập nhật bằng `npm run streets:sync`. */
export function createAddressLocator(): AddressLocator {
  return {
    locate({ ward, street, houseNumber }) {
      const streets = byWard.get(ward) ?? [];
      const name = findStreet(streets.map(([each]) => each), street);
      const found = streets.find(([each]) => each === name);
      if (!found) return null;
      const [, middle, houses] = found;
      const house = findHouse(houses, houseNumber);
      const [latitude, longitude] = house ? [house[1], house[2]] : middle;
      return { latitude, longitude };
    },
  };
}
