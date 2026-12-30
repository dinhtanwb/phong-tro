/** Khung chung của các trang đăng nhập, đăng ký, đặt lại mật khẩu. Điện thoại thì bỏ viền cho rộng chỗ. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-lg px-4 py-8 sm:py-16">
      <div className="sm:rounded-3xl sm:border sm:border-line sm:p-10">{children}</div>
    </main>
  );
}
