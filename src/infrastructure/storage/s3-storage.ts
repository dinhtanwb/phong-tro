import { AwsClient } from "aws4fetch";
import type { ImageStorage } from "../../core/listings/ports";

export interface S3Config {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

/** Giao thức S3 chuẩn: dùng được với Cloudflare R2, Supabase Storage, MinIO, AWS. Vùng chứa phải cho đọc công khai. */
export function createS3Storage({ endpoint, region, bucket, accessKeyId, secretAccessKey }: S3Config): ImageStorage {
  const client = new AwsClient({ accessKeyId, secretAccessKey, region, service: "s3", retries: 2 });
  const base = `${endpoint.replace(/\/+$/, "")}/${bucket}`;

  async function send(key: string, init: RequestInit) {
    const response = await client.fetch(`${base}/${key}`, { ...init, signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`Nơi lưu ảnh trả về ${response.status} cho ${init.method}`);
    return response;
  }

  return {
    // Mỗi ảnh có khóa riêng và không bao giờ bị ghi đè, nên cho trình duyệt giữ lâu.
    async put(key, bytes, type) {
      await send(key, { method: "PUT", body: bytes, headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } });
    },
    async copy(from, to) {
      const response = await send(to, { method: "PUT", headers: { "x-amz-copy-source": `/${bucket}/${from}` } });
      // Khi chép, S3 có thể trả về mã 200 nhưng nội dung là báo lỗi.
      if (!(await response.text()).includes("CopyObjectResult")) throw new Error("Nơi lưu ảnh không chép được ảnh.");
    },
    // S3 trả về thành công cả khi ảnh không tồn tại.
    async remove(key) {
      await send(key, { method: "DELETE" });
    },
  };
}
