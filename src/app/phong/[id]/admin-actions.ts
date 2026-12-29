"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { verifyListing } from "@/core/listings/verify-listing";
import { getReviews } from "@/server/container";
import { getCurrentUser } from "@/server/session";

/** `seen` là lúc sửa cuối của bản đang xem, tính bằng mili giây. Trả về câu báo lỗi, hoặc chuỗi trống nếu xong. */
export async function verifyListingAction(id: string, seen: number): Promise<string> {
  let result;
  try {
    result = await verifyListing(getReviews(), await getCurrentUser(), String(id), new Date(Number(seen)));
  } catch (error) {
    console.error("Gắn nhãn xác minh lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa gắn được nhãn. Bạn thử lại sau ít phút.";
  }
  if (result === "sign_in") redirect(`/dang-nhap?tiep=${encodeURIComponent(`/phong/${id}`)}`);
  if (result === "wrong_role") redirect("/khong-co-quyen");
  if (result === "not_found") return "Tin vừa được sửa hoặc không còn hiển thị. Bạn tải lại trang để xem bản mới nhất.";
  refresh();
  return "";
}
