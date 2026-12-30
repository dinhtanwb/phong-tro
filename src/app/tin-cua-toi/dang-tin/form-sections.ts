import type { DraftErrorField, DraftErrors } from "@/core/listings/draft-errors";
import { FEE_TYPES } from "@/core/listings/fees";
import { MIN_IMAGES } from "@/core/listings/images";
import { feeLabels } from "../../labels";

/** Tên ngắn của các ô, dùng khi liệt kê chỗ còn thiếu. */
const fieldNames: Partial<Record<DraftErrorField, string>> = {
  title: "Tiêu đề", roomType: "Loại phòng", areaSqm: "Diện tích", maxOccupants: "Số người ở", bedrooms: "Số phòng ngủ", description: "Mô tả",
  images: `cần ít nhất ${MIN_IMAGES} ảnh`, monthlyRent: "Giá thuê", deposit: "Tiền cọc", ward: "Phường, xã", street: "Tên đường",
  ...Object.fromEntries(FEE_TYPES.flatMap((type) => [[`${type}Unit`, feeLabels[type]], [`${type}Amount`, `Đơn giá ${feeLabels[type].toLowerCase()}`]])),
};

/** Các phần bắt buộc của form, theo thứ tự trên trang. Mỗi phần liệt kê các ô có thể báo lỗi. */
export const FORM_SECTIONS: readonly { id: string; label: string; fields: readonly DraftErrorField[] }[] = [
  { id: "phan-phong", label: "Phòng", fields: ["title", "roomType", "areaSqm", "maxOccupants", "bedrooms", "description"] },
  { id: "phan-anh", label: "Ảnh", fields: ["images"] },
  { id: "phan-gia", label: "Giá", fields: ["monthlyRent", "deposit"] },
  { id: "phan-phi", label: "Phí", fields: FEE_TYPES.flatMap((type): DraftErrorField[] => [`${type}Unit`, `${type}Amount`]) },
  { id: "phan-dia-chi", label: "Địa chỉ", fields: ["ward", "street"] },
];

/** Từng phần kèm các ô còn thiếu hoặc sai trong phần đó. */
export const sectionStates = (errors: DraftErrors) =>
  FORM_SECTIONS.map(({ id, label, fields }) => {
    const wrong = fields.filter((field) => errors[field] !== undefined);
    return { id, label, wrong, names: wrong.map((field) => fieldNames[field] ?? label) };
  });

/** Mã của phần tử nhận con trỏ khi muốn tới một ô. */
export const PHOTO_BUTTON_ID = "them-anh";
export const targetOf = (field: DraftErrorField) => (field === "images" ? PHOTO_BUTTON_ID : field);
