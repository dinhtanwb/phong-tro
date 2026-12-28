import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/server/session";
import { userRoleLabels } from "./labels";
import { nameInitial } from "./name-initial";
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

/** Chữ cái đại diện cho tài khoản đang dùng. Tên đầy đủ vẫn có khi rê chuột và cho trình đọc màn hình. */
export async function AccountAvatar() {
  const user = await findUser();
  if (!user) return null;
  const description = `Đang đăng nhập: ${user.fullName}, ${userRoleLabels[user.role]}`;
  return (
    <span
      role="img" aria-label={description} title={description}
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand font-semibold text-white sm:order-last"
    >
      {nameInitial(user.fullName)}
    </span>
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
