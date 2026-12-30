import type { Metadata } from "next";
import { userRoleLabels } from "../labels";
import { requirePage } from "../require-page";
import { DeleteForm } from "./delete-form";
import { PasswordForm } from "./password-form";
import { PhoneStatus } from "./phone-status";
import { ProfileForm } from "./profile-form";
import { VerifyEmailNotice } from "./verify-email-notice";

export const metadata: Metadata = { title: "Tài khoản | Phòng trọ TP.HCM" };

export default async function AccountPage() {
  const user = await requirePage("/tai-khoan");
  return (
    <main className="mx-auto max-w-md px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Tài khoản</h1>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        <dt className="text-muted">Email</dt>
        <dd className="min-w-0 break-words">{user.email}{user.emailVerified && <span className="text-sm text-muted"> · Đã xác nhận</span>}</dd>
        <dt className="text-muted">Vai trò</dt>
        <dd>{userRoleLabels[user.role]}</dd>
      </dl>
      {!user.emailVerified && <VerifyEmailNotice />}
      <Section title="Thông tin liên hệ">
        <ProfileForm fullName={user.fullName} phone={user.phone ?? ""} isLandlord={user.role !== "renter"} />
        {user.role !== "renter" && <PhoneStatus user={user} />}
      </Section>
      <Section title="Đổi mật khẩu"><PasswordForm /></Section>
      {user.role !== "admin" && <Section title="Xóa tài khoản"><DeleteForm isLandlord={user.role === "landlord"} /></Section>}
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 border-t border-line pt-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}
