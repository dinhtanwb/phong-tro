import "server-only";
import { redirect } from "next/navigation";
import { checkAccess } from "@/core/accounts/access";
import { getCurrentUser } from "@/server/session";
import { PRIVATE_PAGES, type PrivatePage } from "./private-pages";

/**
 * Gọi ở dòng đầu của mỗi trang riêng, không gọi trong layout vì layout không chạy lại khi chuyển trang.
 * Chỉ chặn việc xem trang: thao tác sửa dữ liệu vẫn phải tự kiểm tra quyền trong core.
 */
export async function requirePage(page: PrivatePage) {
  const user = await getCurrentUser();
  if (checkAccess(user, PRIVATE_PAGES[page].roles) === "wrong_role") redirect("/khong-co-quyen");
  return user ?? redirect(`/dang-nhap?tiep=${encodeURIComponent(page)}`);
}
