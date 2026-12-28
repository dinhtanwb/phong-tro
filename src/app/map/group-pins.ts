/** Kích thước lớn nhất của một nhãn ghim, tính bằng px. Gần nhau hơn mức này thì nhãn đè lên nhau. */
const PIN = { width: 88, height: 34 };

/** Gộp các ghim sẽ đè lên nhau. Ghim đầu tiên của mỗi nhóm là vị trí của nhóm. */
export function groupPins<T extends { x: number; y: number }>(pins: T[]): [T, ...T[]][] {
  const groups: [T, ...T[]][] = [];
  for (const pin of pins) {
    const group = groups.find(([first]) => Math.abs(first.x - pin.x) < PIN.width && Math.abs(first.y - pin.y) < PIN.height);
    if (group) group.push(pin);
    else groups.push([pin]);
  }
  return groups;
}
