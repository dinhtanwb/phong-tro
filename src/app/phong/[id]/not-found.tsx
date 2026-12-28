import Link from "next/link";

export default function ListingNotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-2xl font-bold">Không tìm thấy phòng này</h1>
      <p className="mt-2 text-muted">Phòng có thể đã được thuê hoặc tin không còn hiển thị.</p>
      <Link href="/" className="mt-6 inline-block rounded-lg bg-brand px-4 py-3 font-semibold text-white">Xem phòng khác</Link>
    </main>
  );
}
