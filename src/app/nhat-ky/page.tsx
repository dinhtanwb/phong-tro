import type { Metadata } from "next";
import Link from "next/link";
import { getReviews } from "@/server/container";
import { LogList } from "../log-list";
import { requirePage } from "../require-page";

export const metadata: Metadata = { title: "Nhật ký admin | Phòng trọ TP.HCM" };

const PER_PAGE = 50;

export default async function AdminLogPage({ searchParams }: PageProps<"/nhat-ky">) {
  await requirePage("/nhat-ky");
  const { trang } = await searchParams;
  const page = typeof trang === "string" && /^[1-9]\d{0,3}$/.test(trang) ? Number(trang) : 1;
  // Lấy dư một dòng để biết còn trang sau không.
  const entries = await getReviews().listActions({ limit: PER_PAGE + 1, offset: (page - 1) * PER_PAGE });
  const linkStyle = "inline-flex min-h-12 items-center font-semibold text-brand underline";
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Nhật ký admin</h1>
      <p className="mt-2 text-muted">Mọi thao tác của admin với tin, báo cáo và tài khoản. Mới nhất ở trên, không sửa hay xóa được.</p>
      {entries.length === 0 && <p className="mt-6">{page === 1 ? "Chưa có thao tác nào." : "Không còn thao tác nào cũ hơn."}</p>}
      <div className="mt-4"><LogList entries={entries.slice(0, PER_PAGE)} /></div>
      <nav aria-label="Chuyển trang" className="mt-4 flex justify-between gap-4">
        {page > 1 && <Link href={page === 2 ? "/nhat-ky" : `/nhat-ky?trang=${page - 1}`} className={linkStyle}>Mới hơn</Link>}
        {entries.length > PER_PAGE && <Link href={`/nhat-ky?trang=${page + 1}`} className={`${linkStyle} ml-auto`}>Cũ hơn</Link>}
      </nav>
    </main>
  );
}
