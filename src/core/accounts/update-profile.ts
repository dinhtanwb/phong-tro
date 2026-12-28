import { normalizePhone } from "../listings/contact";
import type { AccountStore, CurrentUser } from "./ports";
import { checkFullName, cleanFullName } from "./sign-up";

export type ProfileErrors = { fullName?: "required" | "too_long"; phone?: "invalid" };

export type UpdateProfileResult =
  | { status: "saved"; fullName: string; phone: string | null }
  | { status: "invalid"; errors: ProfileErrors }
  | { status: "signed_out" };

/** Mỗi người chỉ sửa được hồ sơ của chính mình: không nhận id từ form, chỉ lấy từ phiên đăng nhập. */
export async function updateProfile(
  store: Pick<AccountStore, "updateProfile">,
  actor: Pick<CurrentUser, "id"> | null,
  input: { fullName: string; phone: string },
): Promise<UpdateProfileResult> {
  if (!actor) return { status: "signed_out" };
  const fullName = cleanFullName(input.fullName);
  const phone = normalizePhone(input.phone);
  const errors: ProfileErrors = {};
  const nameError = checkFullName(fullName);
  if (nameError) errors.fullName = nameError;
  // Để trống nghĩa là không muốn để số.
  if (input.phone.trim() && !phone) errors.phone = "invalid";
  if (Object.keys(errors).length > 0) return { status: "invalid", errors };
  await store.updateProfile(actor.id, { fullName, phone });
  return { status: "saved", fullName, phone };
}
