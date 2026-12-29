"use server";

import { redirect } from "next/navigation";
import type { Point } from "@/core/geo";
import { MAX_KM_FROM_WARD, setLocation } from "@/core/listings/set-location";
import { getContainer, getOwnListings } from "@/server/container";
import { getCurrentUser } from "@/server/session";

/** Trả về câu báo lỗi. Lưu được thì về trang Tin của tôi. */
export async function setLocationAction(id: string, point: Point): Promise<string> {
  let result;
  try {
    // Dữ liệu từ trình duyệt có thể bị sửa, nên ép về số rồi mới kiểm tra.
    const place = { latitude: Number(point?.latitude), longitude: Number(point?.longitude) };
    const { places, schools } = getContainer();
    result = await setLocation({ own: getOwnListings(), places, schools }, await getCurrentUser(), String(id), place);
  } catch (error) {
    console.error("Ghim vị trí lỗi:", error instanceof Error ? error.message : "không rõ");
    return "Chưa lưu được. Bạn thử lại sau ít phút.";
  }
  switch (result) {
    case "saved": redirect("/tin-cua-toi?da_ghim=1");
    case "sign_in": redirect("/dang-nhap?tiep=/tin-cua-toi");
    case "wrong_role": redirect("/khong-co-quyen");
    case "outside_city": return "Vị trí này nằm ngoài TP.HCM. Bạn kiểm tra lại ghim.";
    case "far_from_ward": return `Vị trí này cách phường, xã ghi trong tin hơn ${MAX_KM_FROM_WARD} km. Bạn kiểm tra lại ghim, hoặc sửa địa chỉ trong tin.`;
    case "not_found": return "Không tìm thấy tin này, hoặc tin không còn ghim được.";
  }
}
