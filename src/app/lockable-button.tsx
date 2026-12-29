"use client";

/**
 * Nút tạm khóa mà vẫn giữ con trỏ. Dùng `disabled` thì trình duyệt bỏ con trỏ khỏi nút,
 * người dùng bàn phím phải bấm Tab lại từ đầu trang.
 */
export function LockableButton({ isLocked, onClick, ...props }: React.ComponentProps<"button"> & { isLocked: boolean }) {
  return (
    <button
      {...props} aria-disabled={isLocked || undefined}
      onClick={(event) => {
        // Chặn cả việc gửi form, kể cả khi bấm Enter trong một ô nhập.
        if (isLocked) event.preventDefault();
        else onClick?.(event);
      }}
    />
  );
}
