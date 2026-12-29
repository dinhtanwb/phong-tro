import { notFound } from "next/navigation";
import { getContainer } from "@/server/container";

/** Kiểm tra ở đây, trước khung chờ, để địa chỉ sai trả về đúng mã 404. */
export default async function SchoolLayout({ params, children }: LayoutProps<"/truong/[code]">) {
  if (!getContainer().schools.find((await params).code)) notFound();
  return children;
}
