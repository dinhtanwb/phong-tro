import { distanceKm } from "../src/core/geo";
import { stripAccents } from "./text";
import type { School, SchoolType } from "../src/core/listings/types";

const UPPER_LEVELS = /^(?:trường )?(?:phân hiệu (?:trường )?)?(?:(đại học|đh|học viện)|(cao đẳng|cđ)) /iu;
// Trung tâm đào tạo tự gọi là học viện, không phải trường đại học.
const NOT_SCHOOLS = /^học viện (?:quốc tế mỹ|nghệ thuật biểu diễn)/iu;
const LOWER_LEVELS = /^(?:trường )?(?:phổ thông|thpt|thcs|tiểu học|trung học (?:phổ thông|cơ sở)|mầm non|mẫu giáo)[\s,&-]/iu;

/** Trường nhiều cấp tính theo cấp cao nhất. null: trung tâm, trường nghề hoặc tên không rõ loại. */
export function schoolTypeOf(name: string): SchoolType | null {
  if (NOT_SCHOOLS.test(name)) return null;
  const upper = UPPER_LEVELS.exec(name);
  if (upper) return upper[1] ? "dai_hoc" : "cao_dang";
  if (!LOWER_LEVELS.test(name)) return null;
  if (/thpt|trung học phổ thông/iu.test(name)) return "thpt";
  if (/thcs|trung học cơ sở/iu.test(name)) return "thcs";
  if (/tiểu học/iu.test(name)) return "tieu_hoc";
  return /mầm non|mẫu giáo/iu.test(name) ? "mam_non" : null;
}

/** "Trường Đại học Luật Thành phố Hồ Chí Minh (cơ sở 2)" thành tên "Trường Đại học Luật TP.HCM" và cơ sở "Cơ sở 2". */
export function splitCampus(raw: string): { name: string; campus: string | null } {
  const text = raw.normalize("NFC").replace(/\s+/g, " ").trim().replace(/(?:thành phố|tp\.?) ?(?:hồ chí minh|hcm)/giu, "TP.HCM");
  const match = /^(.+?)[\s,–-]*[(–-]\s*(?:cơ sở|cs)\s+([^()]+?)[\s)]*$/iu.exec(text);
  return match ? { name: match[1]!.trim(), campus: `Cơ sở ${match[2]!}` } : { name: text, campus: null };
}

/** So tên không phân biệt dấu, viết hoa, chữ "Trường" và "TP.HCM". */
export const nameKey = (name: string) => stripAccents(name).replace(/&/g, " va ").replace(/^truong /, "").replace(/^dh /, "dai hoc ").replace(/^cd /, "cao dang ").replace(/tp\.hcm/g, "").replace(/[^a-z0-9]/g, "");

/**
 * Bỏ mục trùng: cùng loại, cùng tên và ở sát nhau, hoặc cùng khu vực mà không có gì để phân biệt.
 * Giữ mục có tên cơ sở hoặc tên đường.
 */
export function withoutDuplicates(schools: School[]): School[] {
  const kept: School[] = [];
  for (const school of schools.toSorted((a, b) => Number(a.campus === null) - Number(b.campus === null))) {
    const isSame = (other: School) =>
      other.type === school.type && nameKey(other.name) === nameKey(school.name) &&
      (distanceKm(other, school) < 0.5 || (other.ward === school.ward && (school.campus === null || other.campus === school.campus)));
    if (!kept.some(isSame)) kept.push(school);
  }
  return kept;
}
