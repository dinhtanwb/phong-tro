import { expect, test } from "vitest";
import { FORM_SECTIONS, sectionStates, targetOf } from "@/app/tin-cua-toi/dang-tin/form-sections";
import { leavesPage } from "@/app/tin-cua-toi/dang-tin/use-leave-guard";
import { EMPTY_DRAFT } from "@/core/listings/draft";
import { draftErrors } from "@/core/listings/draft-errors";
import { FEE_TYPES } from "@/core/listings/fees";

test("lỗi ở ô nào cũng thuộc đúng một phần của form, nếu không chủ trọ không thấy còn thiếu gì", () => {
  // Phí nào cũng chọn cách tính lạ, để mọi ô phí đều báo lỗi.
  const wrongUnits = Object.fromEntries(FEE_TYPES.map((type) => [`${type}Unit`, "la"]));
  const missingAmounts = { electricityUnit: "per_kwh", waterUnit: "per_m3", parkingUnit: "per_vehicle", internetUnit: "per_month", serviceUnit: "per_month" };
  const listed = FORM_SECTIONS.flatMap(({ fields }) => fields);
  for (const change of [{ ...wrongUnits, deposit: "sai", bedrooms: "" }, missingAmounts]) {
    for (const field of Object.keys(draftErrors({ ...EMPTY_DRAFT, ...change }, []))) expect(listed.filter((name) => name === field), field).toHaveLength(1);
  }
});

test("mỗi phần nêu tên các ô còn thiếu, phần đã đủ thì trống", () => {
  const states = sectionStates({ roomType: "required", electricityAmount: "required" });
  expect(states.map(({ label, names }) => [label, names])).toEqual([["Phòng", ["Loại phòng"]], ["Ảnh", []], ["Giá", []], ["Phí", ["Đơn giá điện"]], ["Địa chỉ", []]]);
  expect([targetOf("images"), targetOf("title")]).toEqual(["them-anh", "title"]);
});

const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
const here = "https://a.vn/tin-cua-toi/dang-tin";
test.each([
  ["sang trang khác", click, { href: "https://a.vn/", target: "" }, true],
  ["mở thẻ mới", click, { href: "https://a.vn/quy-dinh-dang-tin", target: "_blank" }, false],
  ["giữ Cmd", { ...click, metaKey: true }, { href: "https://a.vn/", target: "" }, false],
  ["cuộn trong trang", click, { href: `${here}#noi-dung`, target: "" }, false],
  ["gọi điện", click, { href: "tel:0901234567", target: "" }, false],
])("chỉ hỏi lại khi link làm mất chữ đang gõ: %s", (_, event, link, expected) => {
  expect(leavesPage(event, link, here)).toBe(expected);
});
