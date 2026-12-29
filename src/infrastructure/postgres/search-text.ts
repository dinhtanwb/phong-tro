import { and, sql, type SQL, type SQLWrapper } from "drizzle-orm";

/** Bỏ dấu và viết thường, làm trong JavaScript cho chữ người dùng gõ. Phải khớp với `plain` bên dưới. */
const toPlain = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d");

/** Cùng phép bỏ dấu, viết bằng PostgreSQL chuẩn nên không cần cài thêm phần mở rộng. */
const plain = (column: SQLWrapper) => sql`translate(regexp_replace(normalize(lower(${column}), NFD), '[\u0300-\u036f]', '', 'g'), 'đ', 'd')`;

/** Mọi từ đã gõ đều phải có trong một trong các cột, không cần đúng thứ tự. undefined nếu không gõ gì. */
export function matchesWords(text: string, columns: readonly SQLWrapper[]): SQL | undefined {
  const all = sql.join(columns.map((column) => sql`coalesce(${plain(column)}, '')`), sql` || ' ' || `);
  const words = toPlain(text).split(/\s+/).filter(Boolean).slice(0, 10);
  return and(...words.map((word) => sql`strpos(${all}, ${word}) > 0`));
}
