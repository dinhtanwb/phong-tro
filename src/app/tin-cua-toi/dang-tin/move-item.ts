/** Chuyển một phần tử sang vị trí khác, các phần tử còn lại giữ nguyên thứ tự. */
export function moveItem<Item>(items: readonly Item[], from: number, to: number): Item[] {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length) return [...items];
  const rest = items.toSpliced(from, 1);
  return rest.toSpliced(to, 0, items[from]!);
}
