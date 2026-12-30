import Form from "next/form";
import { Icon } from "./icons";
import { searchPill, segment, segmentLabel } from "./search-styles";

export const Divider = () => <span aria-hidden className="mx-4 h-px bg-line sm:mx-0 sm:h-8 sm:w-px" />;

/** Thanh tìm ở các trang của admin. `children` là ô lọc thêm bên cạnh ô gõ chữ, `below` là phần nằm dưới thanh. */
export function SearchPill({ action, label, text, hint, below, children }: { action: string; label: string; text: string; hint: string; below?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Form action={action} role="search" className="mt-6">
      <div className={searchPill}>
        <label className={`${segment} sm:flex-[2]`}>
          <span className={segmentLabel}>{label}</span>
          <input key={text} name="tim" type="search" defaultValue={text} maxLength={200} aria-describedby="tim-ghi-chu" className="block h-7 w-full bg-transparent text-base" />
        </label>
        <Divider />
        {children}
        <button className="mt-1 inline-flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand px-6 font-semibold text-white sm:mt-0"><Icon name="search" className="size-5" />Tìm</button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-6 sm:px-6">
        <p id="tim-ghi-chu" className="text-sm text-muted">{hint}</p>
        {below}
      </div>
    </Form>
  );
}
