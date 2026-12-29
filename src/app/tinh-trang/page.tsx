import type { Metadata } from "next";
import Link from "next/link";
import { checkHealth } from "@/core/ops/health";
import { allProbes } from "@/server/health";
import { formatNumber } from "../labels";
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
  await requirePage("/tinh-trang");
  const checks = await checkHealth(allProbes);
  const broken = checks.filter(({ isOk }) => !isOk).length;
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Tình trạng hệ thống</h1>
      <p className="mt-2 text-muted">{broken === 0 ? "Mọi phần đang hoạt động." : `${broken} phần đang có vấn đề.`} Vừa kiểm tra xong, tải lại trang để kiểm tra lại.</p>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {checks.map(({ name, isOk, ms, reason }) => (
          <li key={name} className="py-3">
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-semibold">{labels[name].title}</h2>
              <p className={`shrink-0 font-semibold ${isOk ? "text-brand" : "text-red-700"}`}>{isOk ? "Tốt" : "Hỏng"}</p>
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
      <Link href="/loi-he-thong" className="mt-2 inline-flex min-h-12 items-center font-semibold text-brand underline">Xem lỗi hệ thống</Link>
    </main>
  );
}
