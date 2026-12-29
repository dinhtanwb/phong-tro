import { expect, test } from "vitest";
import { changeOf } from "@/core/listings/saved-changes";
import type { ListingStatus } from "@/core/listings/types";

const saved = (status: ListingStatus, monthlyRent = 3, knownRent: number | null = 3, knownRented = false) => ({ status, monthlyRent, knownRent, knownRented });

test.each([
  [saved("published"), null],
  [saved("published", 2), { kind: "rent", before: 3 }],
  [saved("published", 2, null), null],
  [saved("rented", 2), { kind: "rented" }],
  [saved("rented", 3, 3, true), null],
  [saved("published", 3, 3, true), { kind: "available" }],
  [saved("published", 4, 3, true), { kind: "rent", before: 3 }],
  // Giá của tin chưa duyệt không được lộ ra.
  [saved("pending", 2), null], [saved("hidden", 2), null], [saved("rejected", 2), null],
])("thay đổi cần báo %#", (item, change) => expect(changeOf(item)).toEqual(change));
