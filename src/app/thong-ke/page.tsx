import type { Metadata } from "next";
import type { WeekStats } from "@/core/listings/types";
import { getReviews } from "@/server/container";
import { formatNumber } from "../labels";
import { AccountPage, PageHeader } from "../page-shell";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Thống kê theo tuần | Phòng trọ TP.HCM" };

const WEEKS = 12;

const COLUMNS: { key: Exclude<keyof WeekStats, "monday">; label: string }[] = [
  { key: "submitted", label: "Tin gửi" }, { key: "approved", label: "Duyệt" }, { key: "rejected", label: "Từ chối" }, { key: "reported", label: "Báo cáo" }, { key: "blocked", label: "Ẩn tin" },
];

export default async function WeeklyStatsPage() {
  const user = await requirePage("/thong-ke");
  const weeks = await getReviews().weeklyStats({ weeks: WEEKS, now: new Date() });
  return (
    <AccountPage page="/thong-ke" role={user.role}>
      <PageHeader title="Thống kê theo tuần">{WEEKS} tuần gần nhất, tuần này ở trên cùng và chưa đủ ngày. Tuần bắt đầu từ thứ hai. Không gồm phòng minh họa.</PageHeader>
      <div className="card mt-6 overflow-x-auto px-4 sm:px-6">
        <table className="w-full text-sm sm:text-base">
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
                <tr key={week.monday} className="border-b border-line last:border-b-0">
                  <th scope="row" className="py-3 pr-2 text-left font-medium"><time dateTime={week.monday}>{day}/{month}/{year}</time></th>
                  {COLUMNS.map(({ key }) => <td key={key} className={`py-3 pl-2 text-right tabular-nums ${week[key] === 0 ? "text-muted" : "font-semibold"}`}>{formatNumber(week[key])}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted">Tin chủ trọ đã xóa không còn trong cột “Tin gửi”. Tin sửa rồi duyệt lại được tính thêm một lần ở cột “Duyệt” hoặc “Từ chối”.</p>
    </AccountPage>
  );
}
