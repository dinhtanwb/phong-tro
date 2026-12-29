import { loadSaved } from "./load-saved";
import { SyncSaved } from "./saved";

/** Đặt ở khung trang, để mọi nút trái tim biết tin nào đã lưu. */
export async function SavedIds() {
  const saved = await loadSaved();
  return <SyncSaved ids={saved.map(({ id }) => id)} noted={saved.filter(({ note }) => note).map(({ id }) => id)} />;
}
