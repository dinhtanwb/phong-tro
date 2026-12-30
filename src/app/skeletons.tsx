/** Khối xám giữ chỗ, gần bằng kích thước nội dung thật để trang không nhảy khi tải xong. */
const Block = ({ className }: { className: string }) => <div className={`rounded-lg bg-line ${className}`} />;

/** Trình đọc màn hình chỉ nghe `label`, các khối giữ chỗ được ẩn đi. */
function Skeleton({ label, className, children }: { label: string; className: string; children: React.ReactNode }) {
  return (
    <main aria-busy="true" className={`mx-auto px-4 ${className}`}>
      <p role="status" className="sr-only">{label}</p>
      <div aria-hidden className="animate-pulse motion-reduce:animate-none">{children}</div>
    </main>
  );
}

function CardBlocks({ count }: { count: number }) {
  return (
    <div className="mt-5 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <Block className="aspect-[4/3]" />
          <Block className="mt-3 h-6 w-2/5" />
          <Block className="mt-2 h-5 w-4/5" />
          <Block className="mt-2 h-4 w-3/5" />
        </div>
      ))}
    </div>
  );
}

/** Trang tìm phòng: tiêu đề, bộ lọc rồi tới thẻ phòng. */
export function SearchSkeleton() {
  return (
    <Skeleton label="Đang tải phòng…" className="max-w-6xl py-6 sm:py-10">
      <Block className="h-9 w-4/5 max-w-md" />
      <Block className="mt-3 h-5 w-3/5 max-w-sm" />
      <Block className="mt-5 h-72 sm:mt-6" />
      <Block className="mt-6 h-7 w-48 sm:mt-8" />
      <CardBlocks count={6} />
    </Skeleton>
  );
}

/** Trang chỉ có thẻ phòng. */
export function CardsSkeleton() {
  return (
    <Skeleton label="Đang tải phòng…" className="max-w-6xl py-8 sm:py-12">
      <Block className="h-8 w-3/5 max-w-xs" />
      <CardBlocks count={6} />
    </Skeleton>
  );
}

/** Trang chi tiết phòng: ảnh, tiêu đề, giá, nút liên hệ. */
export function ListingSkeleton() {
  return (
    <Skeleton label="Đang tải thông tin phòng…" className="max-w-5xl py-6 sm:py-10">
      <Block className="h-6 w-36" />
      <Block className="mt-5 aspect-[4/3] w-[88%] sm:aspect-[2/1] sm:w-full" />
      <Block className="mt-6 h-8 w-4/5" />
      <Block className="mt-3 h-5 w-3/5" />
      <Block className="mt-4 h-8 w-2/5" />
      <Block className="mt-5 h-12 w-full max-w-sm" />
      <Block className="mt-6 h-40" />
    </Skeleton>
  );
}

/** Trang quản lý: tiêu đề rồi tới danh sách các dòng. */
export function RowsSkeleton() {
  return (
    <Skeleton label="Đang tải…" className="max-w-xl py-8 sm:py-12">
      <Block className="h-8 w-3/5" />
      <Block className="mt-4 h-12" />
      <div className="mt-6 grid gap-3">
        {Array.from({ length: 5 }, (_, i) => <Block key={i} className="h-26" />)}
      </div>
    </Skeleton>
  );
}

/** Trang có biểu mẫu: tiêu đề rồi tới các ô nhập. */
export function FormSkeleton() {
  return (
    <Skeleton label="Đang tải…" className="max-w-md py-8 sm:py-12">
      <Block className="h-8 w-3/5" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="mt-5">
          <Block className="h-4 w-1/3" />
          <Block className="mt-2 h-12" />
        </div>
      ))}
      <Block className="mt-6 h-12" />
    </Skeleton>
  );
}
