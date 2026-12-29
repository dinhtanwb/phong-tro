import type { Metadata } from "next";
import type { WeekStats } from "@/core/listings/types";
import { getReviews } from "@/server/container";
import { formatNumber } from "../labels";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Thống kê theo tuần | Phòng trọ TP.HCM" };

const WEEKS = 12;

const COLUMNS: { key: Exclude<keyof WeekStats, "monday">; label: string }[] = [
  { key: "submitted", label: "Tin gửi" }, { key: "approved", label: "Duyệt" }, { key: "rejected", label: "Từ chối" }, { key: "reported", label: "Báo cáo" }, { key: "blocked", label: "Ẩn tin" },
];

export default async function WeeklyStatsPage() {
  await requirePage("/thong-ke");
  const weeks = await getReviews().weeklyStats({ weeks: WEEKS, now: new Date() });
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Thống kê theo tuần</h1>
      <p className="mt-2 text-muted">{WEEKS} tuần gần nhất, tuần này ở trên cùng và chưa đủ ngày. Tuần bắt đầu từ thứ hai. Không gồm phòng minh họa.</p>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line align-bottom">
              <th scope="col" className="py-3 pr-2 text-left font-semibold">Tuần từ</th>
              {COLUMNS.map(({ key, label }) => <th key={key} scope="col" className="py-3 pl-2 text-right font-semibold">{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => {
              const [year, month, day] = week.monday.split("-");
              return (
                <tr key={week.monday} className="border-b border-line">
                  <th scope="row" className="py-3 pr-2 text-left font-medium"><time dateTime={week.monday}>{day}/{month}/{year}</time></th>
                  {COLUMNS.map(({ key }) => <td key={key} className={`py-3 pl-2 text-right tabular-nums ${week[key] === 0 ? "text-muted" : "font-semibold"}`}>{formatNumber(week[key])}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted">Tin chủ trọ đã xóa không còn trong cột “Tin gửi”. Tin sửa rồi duyệt lại được tính thêm một lần ở cột “Duyệt” hoặc “Từ chối”.</p>
    </main>
  );
}
