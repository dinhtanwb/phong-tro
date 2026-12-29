import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { countChanges } from "@/core/listings/saved-changes";
import { getCurrentUser } from "@/server/session";
import { AccountMenu } from "./account-menu";
import { userRoleLabels } from "./labels";
import { loadSaved } from "./load-saved";
import { nameInitial } from "./name-initial";
import { linksFor } from "./private-pages";

/** Lỗi ở phần tài khoản không được làm hỏng việc tìm và xem phòng, nên coi như chưa đăng nhập. */
async function findUser() {
  try {
    return await getCurrentUser();
  } catch (error) {
    // Next.js báo "trang này phải dựng lúc có yêu cầu" bằng cách ném lỗi, không được nuốt mất.
    unstable_rethrow(error);
    console.error("Không đọc được phiên đăng nhập:", error instanceof Error ? error.message : "không rõ");
    return null;
  }
}

/** Avatar kèm vai trò, bấm vào thì mở menu của tài khoản đang dùng. */
export async function CurrentAccount() {
  const user = await findUser();
  if (!user) return null;
  const { fullName, email, role } = user;
  const changes = countChanges(await loadSaved());
  const links = linksFor(role).map((link) => (link.href === "/tin-da-luu" && changes > 0 ? { ...link, news: `${changes} thay đổi` } : link));
  return <AccountMenu fullName={fullName} email={email} initial={nameInitial(fullName)} role={userRoleLabels[role]} links={links} />;
}

export async function SignInLink() {
  if (await findUser()) return null;
  // Không đặt "Đăng ký" ở đây: trang đăng nhập đã có liên kết sang đăng ký.
  return <Link href="/dang-nhap" className="inline-flex min-h-12 items-center px-2 font-medium text-brand hover:underline sm:px-3">Đăng nhập</Link>;
}
