import type { Metadata } from "next";
import Link from "next/link";
import { checkHealth } from "@/core/ops/health";
import { allProbes } from "@/server/health";
import { formatNumber } from "../labels";
import { AccountPage, PageHeader, textLink } from "../page-shell";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Tình trạng hệ thống | Phòng trọ TP.HCM" };

const labels: Record<(typeof allProbes)[number]["name"], { title: string; broken: string }> = {
  database: { title: "Cơ sở dữ liệu", broken: "Cả trang web không dùng được." },
  migrations: { title: "Cấu trúc cơ sở dữ liệu", broken: "Một số trang có thể báo lỗi." },
  email: { title: "Gửi thư", broken: "Người dùng không nhận được thư xác nhận và thư đặt lại mật khẩu." },
  images: { title: "Nơi lưu ảnh", broken: "Chủ trọ không tải ảnh lên được." },
  address: { title: "Địa chỉ trang web (APP_URL)", broken: "Liên kết trong thư và sitemap không hoạt động." },
};

export default async function HealthPage() {
  const user = await requirePage("/tinh-trang");
  const checks = await checkHealth(allProbes);
  const broken = checks.filter(({ isOk }) => !isOk).length;
  return (
    <AccountPage page="/tinh-trang" role={user.role}>
      <PageHeader title="Tình trạng hệ thống">
        <p>{broken === 0 ? "Mọi phần đang hoạt động." : `${broken} phần đang có vấn đề.`} Vừa kiểm tra xong, tải lại trang để kiểm tra lại.</p>
      </PageHeader>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {checks.map(({ name, isOk, ms, reason }) => (
          <li key={name} className="card min-w-0 p-5">
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-semibold">{labels[name].title}</h2>
              <p className={`flex shrink-0 items-center gap-2 font-semibold ${isOk ? "text-brand" : "text-red-700"}`}><span aria-hidden className="size-2.5 rounded-full bg-current" />{isOk ? "Tốt" : "Hỏng"}</p>
            </div>
            {isOk ? <p className="text-sm text-muted">Trả lời sau {formatNumber(ms)} ms.</p> : (
              <>
                <p>{labels[name].broken}</p>
                <p className="mt-1 break-words font-mono text-sm">{reason}</p>
              </>
            )}
          </li>
        ))}
      </ul>
      <Link href="/loi-he-thong" className={`mt-3 ${textLink}`}>Xem lỗi hệ thống</Link>
    </AccountPage>
  );
}
