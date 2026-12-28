import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { isImageKey } from "../../core/listings/images";
import type { ImageStorage } from "../../core/listings/ports";

/** Chỉ dùng khi phát triển, để thử tải ảnh mà không cần tài khoản lưu trữ. */
export function createLocalStorage(folder: string): ImageStorage & { read(key: string): Promise<Uint8Array | null> } {
  // Khóa đúng mẫu thì không thể chứa "..", nên không thoát ra ngoài thư mục được.
  const pathOf = (key: string) => {
    if (!isImageKey(key)) throw new Error("Khóa ảnh sai định dạng.");
    return join(folder, key);
  };
  return {
    async put(key, bytes) {
      const path = pathOf(key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, bytes);
    },
    async copy(from, to) {
      const path = pathOf(to);
      await mkdir(dirname(path), { recursive: true });
      await copyFile(pathOf(from), path);
    },
    async remove(key) {
      await rm(pathOf(key), { force: true });
    },
    async read(key) {
      if (!isImageKey(key)) return null;
      return readFile(pathOf(key)).catch(() => null);
    },
  };
}
