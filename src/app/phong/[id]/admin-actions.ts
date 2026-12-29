"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { unverifyListing, verifyListing } from "@/core/listings/verify-listing";
import { getReviews } from "@/server/container";
import { getCurrentUser } from "@/server/session";
import { reportError } from "@/server/report-error";

type Result = "done" | "not_found" | "sign_in" | "wrong_role";

/** Trả về câu báo lỗi, hoặc chuỗi trống nếu xong. */
async function run(id: string, change: () => Promise<Result>, notFound: string): Promise<string> {
  let result;
  try {
    result = await change();
  } catch (error) {
    reportError("Đổi nhãn xác minh", error);
    return "Chưa đổi được nhãn. Bạn thử lại sau ít phút.";
  }
  if (result === "sign_in") redirect(`/dang-nhap?tiep=${encodeURIComponent(`/phong/${id}`)}`);
  if (result === "wrong_role") redirect("/khong-co-quyen");
  if (result === "not_found") return notFound;
  refresh();
  return "";
}

/** `seen` là lúc sửa cuối của bản đang xem, tính bằng mili giây. */
export async function verifyListingAction(id: string, seen: number): Promise<string> {
  return run(
    String(id), async () => verifyListing(getReviews(), await getCurrentUser(), String(id), new Date(Number(seen))),
    "Tin vừa được sửa, đã có nhãn hoặc không còn hiển thị. Bạn tải lại trang để xem bản mới nhất.",
  );
}

export async function unverifyListingAction(id: string): Promise<string> {
  return run(String(id), async () => unverifyListing(getReviews(), await getCurrentUser(), String(id)), "Tin này không còn, hoặc nhãn đã được gỡ. Bạn tải lại trang.");
}
