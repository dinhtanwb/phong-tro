import { Icon, type IconName } from "./icons";

export const primaryButton = "inline-flex min-h-12 items-center rounded-lg bg-brand px-5 font-semibold text-white";

/** Chỗ chưa có gì để xem: nói rõ vì sao và chỉ việc làm tiếp. `isPage` dùng khi cả trang chỉ có khối này. */
export function EmptyState({ icon, title, isPage = false, children }: { icon: IconName; title: string; isPage?: boolean; children: React.ReactNode }) {
  const Heading = isPage ? "h1" : "h2";
  const box = (
    <div className="card grid justify-items-center gap-3 px-5 py-10 text-center sm:px-10 sm:py-14">
      <span className="grid size-16 place-items-center rounded-full bg-tint text-brand"><Icon name={icon} className="size-8" /></span>
      <Heading className={`font-bold tracking-tight text-balance ${isPage ? "text-2xl" : "text-xl"}`}>{title}</Heading>
      {children}
    </div>
  );
  return isPage ? <main className="mx-auto max-w-xl px-4 py-10 sm:py-20">{box}</main> : <div className="mt-6">{box}</div>;
}
