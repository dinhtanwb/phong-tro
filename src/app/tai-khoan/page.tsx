import type { Metadata } from "next";
import { userRoleLabels } from "../labels";
import { AccountPage, PageHeader } from "../page-shell";
import { requirePage } from "../require-page";
import { DeleteForm } from "./delete-form";
import { PasswordForm } from "./password-form";
import { PhoneStatus } from "./phone-status";
import { ProfileForm } from "./profile-form";
import { VerifyEmailNotice } from "./verify-email-notice";

export const metadata: Metadata = { title: "Tài khoản | Phòng trọ TP.HCM" };

export default async function MyAccountPage() {
  const user = await requirePage("/tai-khoan");
  return (
    <AccountPage page="/tai-khoan" role={user.role}>
      <PageHeader title="Tài khoản" />
      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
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
    </AccountPage>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 border-t border-line pt-8 sm:grid sm:grid-cols-[12rem_minmax(0,28rem)] sm:gap-x-10">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <div className="mt-4 sm:mt-0">{children}</div>
    </section>
  );
}
