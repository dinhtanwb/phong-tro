import { MAX_BLOCK_REASON_LENGTH } from "@/core/listings/block-listing";
import { ReasonForm } from "../reason-form";
import { blockListingAction } from "./actions";

export function BlockForm({ id }: { id: string }) {
  return (
    <ReasonForm
      action={blockListingAction.bind(null, id)} title="Ẩn tin vi phạm" maxLength={MAX_BLOCK_REASON_LENGTH} submitText="Xác nhận ẩn tin" pendingText="Đang ẩn…"
      hint="Chủ trọ đọc được lý do này và không tự hiện lại tin được. Không ghi tên người báo cáo."
    />
  );
}
