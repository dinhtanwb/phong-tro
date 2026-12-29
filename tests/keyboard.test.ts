import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { LockableButton } from "@/app/lockable-button";

const click = (isLocked: boolean) => {
  const onClick = vi.fn();
  const event = { preventDefault: vi.fn() };
  const { props } = LockableButton({ isLocked, onClick, children: "Lưu" });
  props.onClick(event);
  return { props, onClick, event };
};

test("nút đang khóa không chạy, không gửi form, nhưng vẫn giữ được con trỏ", () => {
  const { props, onClick, event } = click(true);
  expect(onClick).not.toHaveBeenCalled();
  expect(event.preventDefault).toHaveBeenCalled();
  expect(props).toMatchObject({ "aria-disabled": true });
  expect(props).not.toHaveProperty("disabled");
});

test("nút mở khóa chạy bình thường", () => {
  const { props, onClick, event } = click(false);
  expect(onClick).toHaveBeenCalledOnce();
  expect(event.preventDefault).not.toHaveBeenCalled();
  expect(props["aria-disabled"]).toBeUndefined();
});

test("nút đang chờ máy chủ thì dùng LockableButton, không dùng disabled", () => {
  const files = readdirSync("src/app", { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".tsx"));
  expect(files.filter((file) => /disabled=\{is(Pending|Waiting|Sending)/.test(readFileSync(join("src/app", file), "utf8")))).toEqual([]);
});
