import type { Mailer } from "../accounts/ports";
import type { ReviewStore } from "./ports";

type Deps = { reviews: Pick<ReviewStore, "findOwnerContact">; mailer: Mailer };

/** Gọi sau khi đã duyệt hoặc từ chối xong. `reason` là lý do từ chối, null nếu tin được duyệt. Không gửi gì nếu tin hoặc chủ trọ không còn. */
export async function sendReviewEmail({ reviews, mailer }: Deps, id: string, reason: string | null, links: { listing: string; own: string }): Promise<void> {
  const owner = await reviews.findOwnerContact(id);
  if (!owner) return;
  const { email, fullName, title } = owner;
  await mailer.send(
    reason === null
      ? {
          to: email, subject: `Tin của bạn đã được duyệt: ${title}`,
          text: [`Chào ${fullName},`, `Tin "${title}" đã được duyệt, người thuê thấy tin từ bây giờ:`, links.listing, "Khi phòng đã có người thuê, bạn vào Tin của tôi để đánh dấu, đỡ bị gọi hỏi nhầm."].join("\n\n"),
        }
      : {
          to: email, subject: `Tin của bạn chưa được duyệt: ${title}`,
          text: [`Chào ${fullName},`, `Tin "${title}" chưa được duyệt. Lý do:`, reason, "Bạn sửa tin theo lý do trên rồi gửi duyệt lại:", links.own].join("\n\n"),
        },
  );
}

/** Gọi sau khi admin đã ẩn tin vi phạm. Không nhắc tới người báo cáo. */
export async function sendBlockedEmail({ reviews, mailer }: Deps, id: string, reason: string, links: { own: string }): Promise<void> {
  const owner = await reviews.findOwnerContact(id);
  if (!owner) return;
  const { email, fullName, title } = owner;
  await mailer.send({
    to: email, subject: `Tin của bạn đã bị ẩn: ${title}`,
    text: [
      `Chào ${fullName},`, `Người quản trị đã ẩn tin "${title}" vì vi phạm quy định đăng tin. Người thuê không còn thấy tin này. Lý do:`, reason,
      "Muốn đăng lại, bạn sao chép tin ở trang Tin của tôi, sửa cho đúng rồi gửi duyệt. Xem tin bị ẩn:", links.own,
    ].join("\n\n"),
  });
}
