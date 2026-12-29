import { loadSaved } from "./load-saved";
import { SyncSaved } from "./saved";

/** Đặt ở khung trang, để mọi nút trái tim biết tin nào đã lưu. */
export async function SavedIds() {
  return <SyncSaved ids={(await loadSaved()).map(({ id }) => id)} />;
}
