import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/server/session";
import { userRoleLabels } from "./labels";
import { signOutAction } from "./sign-out-action";

const linkStyle = "min-h-12 items-center px-2 font-medium text-brand hover:underline sm:px-3";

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

/** Tên và vai trò của tài khoản đang dùng. Tên dài thì cắt bớt, vai trò luôn hiện đủ. */
export async function AccountName() {
  const user = await findUser();
  if (!user) return null;
  return (
    <p className="flex min-w-0 flex-1 justify-end gap-1 text-sm sm:order-last sm:max-w-64 sm:flex-initial">
      <span className="sr-only">Đang đăng nhập: </span>
      <span className="truncate font-medium" title={user.fullName}>{user.fullName}</span>
      <span className="shrink-0 text-muted">· {userRoleLabels[user.role]}</span>
    </p>
  );
}

export async function AccountNav() {
  const user = await findUser();
  if (user) {
    return (
      <form action={signOutAction}>
        <button className={`inline-flex cursor-pointer ${linkStyle}`}>Đăng xuất</button>
      </form>
    );
  }
  return (
    <>
      <Link href="/dang-nhap" className={`inline-flex ${linkStyle}`}>Đăng nhập</Link>
      {/* Màn hình hẹp không đủ chỗ: trang đăng nhập có sẵn liên kết sang đăng ký. */}
      <Link href="/dang-ky" className={`hidden sm:inline-flex ${linkStyle}`}>Đăng ký</Link>
    </>
  );
}
