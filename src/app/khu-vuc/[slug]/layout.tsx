import { notFound } from "next/navigation";
import { findWard } from "@/core/listings/ward-slug";
import { getContainer } from "@/server/container";

/** Kiểm tra ở đây, trước khung chờ, để địa chỉ sai trả về đúng mã 404. */
export default async function WardLayout({ params, children }: LayoutProps<"/khu-vuc/[slug]">) {
  if (!findWard(getContainer().wards, (await params).slug)) notFound();
  return children;
}
