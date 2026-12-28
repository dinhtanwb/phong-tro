import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-20">
      <h1 className="text-2xl font-bold">Không tìm thấy trang này</h1>
      <p className="mt-2 text-muted">Địa chỉ không đúng, hoặc nội dung đã bị xóa.</p>
      <Link href="/" className="mt-6 inline-flex h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white">Tìm phòng</Link>
    </main>
  );
}
