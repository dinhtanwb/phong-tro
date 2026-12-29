import type { CurrentUser } from "../accounts/ports";
import { cleanText } from "./draft";
import type { FavoriteStore } from "./ports";

/** Đủ cho người đang tìm phòng, và giữ danh sách gửi kèm mỗi trang luôn nhỏ. */
export const MAX_FAVORITES = 200;

export const MAX_NOTE_LENGTH = 500;

type Actor = Pick<CurrentUser, "id"> | null;

/** Ai đăng nhập cũng lưu được, kể cả chủ trọ. Lưu lại tin đã lưu thì vẫn là "saved". */
export async function saveListing(favorites: Pick<FavoriteStore, "add">, actor: Actor, id: string): Promise<"saved" | "not_found" | "too_many" | "sign_in"> {
  return actor ? favorites.add(actor.id, id, MAX_FAVORITES) : "sign_in";
}

/** Bỏ lưu tin không còn trong danh sách cũng coi là xong, vì kết quả người dùng muốn đã đạt được. */
export async function unsaveListing(favorites: Pick<FavoriteStore, "remove">, actor: Actor, id: string): Promise<"removed" | "sign_in"> {
  if (!actor) return "sign_in";
  await favorites.remove(actor.id, id);
  return "removed";
}

export async function markSavedSeen(favorites: Pick<FavoriteStore, "markSeen">, actor: Actor): Promise<"done" | "sign_in"> {
  if (!actor) return "sign_in";
  await favorites.markSeen(actor.id);
  return "done";
}

/** Ghi chú riêng cho tin đã lưu. Để trống thì xóa ghi chú. */
export async function setSavedNote(favorites: Pick<FavoriteStore, "setNote">, actor: Actor, id: string, note: string): Promise<"saved" | "not_found" | "sign_in"> {
  if (!actor) return "sign_in";
  return (await favorites.setNote(actor.id, id, cleanText(note, MAX_NOTE_LENGTH))) ? "saved" : "not_found";
}
