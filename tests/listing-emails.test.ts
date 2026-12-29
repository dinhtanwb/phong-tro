import { expect, test, vi } from "vitest";
import type { Mailer } from "@/core/accounts/ports";
import { sendBlockedEmail, sendReviewEmail } from "@/core/listings/listing-emails";
import type { ReviewStore } from "@/core/listings/ports";

const owner = { email: "an@example.com", fullName: "An", title: "Phòng có gác" };
const links = { listing: "https://web/phong/1", own: "https://web/tin-cua-toi/1" };
const setup = (found: typeof owner | null = owner) => ({
  reviews: { findOwnerContact: vi.fn<ReviewStore["findOwnerContact"]>(async () => found) },
  mailer: { send: vi.fn<Mailer["send"]>(async () => {}) },
});

test("tin được duyệt: gửi cho chủ tin, kèm link trang người thuê thấy", async () => {
  const deps = setup();
  await sendReviewEmail(deps, "1", null, links);
  expect(deps.reviews.findOwnerContact).toHaveBeenCalledWith("1");
  const mail = deps.mailer.send.mock.lastCall![0];
  expect(mail).toMatchObject({ to: "an@example.com", subject: "Tin của bạn đã được duyệt: Phòng có gác" });
  expect(mail.text).toContain(links.listing);
});

test("tin bị từ chối: kèm lý do và link để sửa", async () => {
  const deps = setup();
  await sendReviewEmail(deps, "1", "Ảnh mờ", links);
  const mail = deps.mailer.send.mock.lastCall![0];
  expect(mail.subject).toBe("Tin của bạn chưa được duyệt: Phòng có gác");
  expect(mail.text).toContain("Ảnh mờ");
  expect(mail.text).toContain(links.own);
});

test("tin đã xóa hoặc chủ trọ không nhận thư được thì không gửi", async () => {
  const deps = setup(null);
  await sendReviewEmail(deps, "1", null, links);
  expect(deps.mailer.send).not.toHaveBeenCalled();
});

test("tin bị ẩn: kèm lý do và link xem tin, tin đã xóa thì không gửi", async () => {
  const deps = setup();
  await sendBlockedEmail(deps, "1", "Ảnh giả", links);
  const mail = deps.mailer.send.mock.lastCall![0];
  expect(mail).toMatchObject({ to: "an@example.com", subject: "Tin của bạn đã bị ẩn: Phòng có gác" });
  expect(mail.text).toContain("Ảnh giả");
  expect(mail.text).toContain(links.own);
  const gone = setup(null);
  await sendBlockedEmail(gone, "1", "Ảnh giả", links);
  expect(gone.mailer.send).not.toHaveBeenCalled();
});
