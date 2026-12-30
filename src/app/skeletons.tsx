import { AuthShell } from "./auth-shell";
import { CARD_GRID } from "./card-row";

/** Khối xám giữ chỗ, gần bằng kích thước nội dung thật để trang không nhảy khi tải xong. */
const Block = ({ className }: { className: string }) => <div className={`rounded-lg bg-line ${className}`} />;

/**
 * Khung chờ phải cao hơn hẳn màn hình. Thấp quá thì Next.js thấy đầu trang vẫn trong tầm nhìn nên không cuộn lên,
 * rồi trình duyệt trả lại chỗ cuộn cũ: bấm vào phòng ở cuối danh sách sẽ mở ra giữa trang chi tiết.
 */
const TALL = "min-h-[200vh]";

/** Trình đọc màn hình chỉ nghe `label`, các khối giữ chỗ được ẩn đi. */
function Skeleton({ label, className, children }: { label: string; className: string; children: React.ReactNode }) {
  return (
    <main aria-busy="true" className={`mx-auto px-4 ${TALL} ${className}`}>
      <p role="status" className="sr-only">{label}</p>
      <div aria-hidden className="animate-pulse motion-reduce:animate-none">{children}</div>
    </main>
  );
}

function CardBlocks({ count }: { count: number }) {
  return (
    <div className={`mt-6 ${CARD_GRID}`}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className="aspect-square rounded-2xl bg-line" />
          <Block className="mt-3 h-6 w-2/5" />
          <Block className="mt-2 h-5 w-4/5" />
          <Block className="mt-2 h-4 w-3/5" />
        </div>
      ))}
    </div>
  );
}

/** Trang tìm phòng: tiêu đề, thanh tìm, hàng loại phòng rồi tới thẻ phòng. */
export function SearchSkeleton() {
  return (
    <Skeleton label="Đang tải phòng…" className="max-w-7xl pt-8 pb-10 sm:px-6 sm:pt-12">
      <Block className="mx-auto h-9 w-4/5 max-w-md" />
      <div className="mx-auto mt-6 h-72 max-w-4xl rounded-[1.75rem] border border-line sm:mt-8 sm:h-18 sm:rounded-full" />
      <Block className="mx-auto mt-15 h-14 max-w-xl" />
      <Block className="mt-9 h-8 w-56" />
      <CardBlocks count={8} />
    </Skeleton>
  );
}

/** Trang chỉ có thẻ phòng. */
export function CardsSkeleton() {
  return (
    <Skeleton label="Đang tải phòng…" className="max-w-7xl py-8 sm:px-6 sm:py-12">
      <Block className="h-8 w-3/5 max-w-xs" />
      <CardBlocks count={6} />
    </Skeleton>
  );
}

/** Trang chi tiết phòng: ảnh, tiêu đề, giá, nút liên hệ. */
export function ListingSkeleton() {
  return (
    <Skeleton label="Đang tải thông tin phòng…" className="max-w-6xl py-6 sm:py-10">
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

/** Trang của tài khoản: menu bên trái ở màn hình rộng, tiêu đề rồi tới danh sách. */
export function RowsSkeleton() {
  return (
    <Skeleton label="Đang tải…" className="max-w-7xl py-8 sm:px-6 sm:py-10">
      <div className="lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-x-12">
        <div className="hidden content-start gap-3 lg:grid">{Array.from({ length: 6 }, (_, i) => <Block key={i} className="h-9" />)}</div>
        <div>
          <Block className="h-9 w-3/5 max-w-xs" />
          <Block className="mt-6 h-14" />
          <div className="mt-6 grid gap-4">{Array.from({ length: 5 }, (_, i) => <Block key={i} className="h-26" />)}</div>
        </div>
      </div>
    </Skeleton>
  );
}

/** Trang có biểu mẫu: tiêu đề rồi tới các ô nhập. */
export function FormSkeleton() {
  return (
    <Skeleton label="Đang tải…" className="max-w-5xl py-6 sm:py-10">
      <Block className="h-6 w-36" />
      <Block className="mt-4 h-9 w-3/5 max-w-xs" />
      <div className="mt-8 lg:pl-66">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="mt-5">
            <Block className="h-4 w-1/3" />
            <Block className="mt-2 h-12" />
          </div>
        ))}
        <Block className="mt-6 h-12" />
      </div>
    </Skeleton>
  );
}

/** Các trang đăng nhập, đăng ký: cùng cảnh nền với trang thật để không chớp khi tải xong. */
export function AuthSkeleton() {
  return (
    <div className={TALL}>
      <AuthShell>
        <p role="status" className="sr-only">Đang tải…</p>
        <div aria-hidden className="animate-pulse motion-reduce:animate-none">
          <Block className="h-8 w-3/5" />
          {[0, 1, 2].map((i) => <Block key={i} className="mt-5 h-12" />)}
        </div>
      </AuthShell>
    </div>
  );
}
