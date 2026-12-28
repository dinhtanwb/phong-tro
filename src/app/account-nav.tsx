import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/server/session";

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

export async function AccountNav() {
  const user = await findUser();
  if (user) {
    return <span className="inline-flex min-h-12 max-w-28 items-center px-2 sm:max-w-48 sm:px-3"><span className="truncate" title={user.fullName}>{user.fullName}</span></span>;
  }
  return (
    <>
      <Link href="/dang-nhap" className={`inline-flex ${linkStyle}`}>Đăng nhập</Link>
      {/* Màn hình hẹp không đủ chỗ: trang đăng nhập có sẵn liên kết sang đăng ký. */}
      <Link href="/dang-ky" className={`hidden sm:inline-flex ${linkStyle}`}>Đăng ký</Link>
    </>
  );
}
