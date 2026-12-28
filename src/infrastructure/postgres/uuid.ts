const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** PostgreSQL báo lỗi khi so sánh cột uuid với chuỗi sai định dạng, nên phải kiểm tra trước. */
export const isUuid = (value: string) => UUID.test(value);
