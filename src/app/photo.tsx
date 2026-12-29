"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * Ảnh phòng. Trình duyệt chọn cỡ ảnh theo `sizes`, là bề rộng của ảnh trên màn hình.
 * Khung ngoài quyết định kích thước hiển thị, qua `className`.
 */
export function Photo({ src, alt, sizes, eager = false, className }: { src: string; alt: string; sizes: string; eager?: boolean; className: string }) {
  const [failedSrc, setFailedSrc] = useState("");
  const showOriginal = () => setFailedSrc(src);
  return (
    <Image
      // Không thu nhỏ được, ví dụ hết hạn mức xử lý ảnh, thì tải ảnh gốc. Đổi key để trình duyệt thử lại từ đầu.
      key={failedSrc === src ? "goc" : "thu-nho"} unoptimized={failedSrc === src}
      // Ảnh có thể đã lỗi trước khi JavaScript chạy, lúc đó không còn sự kiện error.
      ref={(image) => { if (image?.complete && image.naturalWidth === 0 && image.currentSrc.includes("/_next/image")) showOriginal(); }}
      onError={() => { if (failedSrc !== src) showOriginal(); }}
      src={src} alt={alt} sizes={sizes} width={1200} height={900} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined}
      className={className}
    />
  );
}
