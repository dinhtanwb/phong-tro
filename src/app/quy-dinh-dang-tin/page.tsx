import type { Metadata } from "next";
import { MIN_IMAGES } from "@/core/listings/images";
import { Icon } from "../icons";
import { PageHeader } from "../page-shell";
import { SUBMIT_RULE } from "@/core/listings/submit-draft";

export const metadata: Metadata = {
  title: "Quy định đăng tin | Phòng trọ TP.HCM",
  description: "Tin phòng trọ cần có gì, điều gì không được đăng, và tin vi phạm bị xử lý thế nào.",
};

const SECTIONS = [
  {
    title: "Tin cần có", icon: "home",
    items: [
      "Phòng có thật, còn trống, và bạn có quyền cho thuê.",
      "Giá thuê, tiền cọc và các khoản phí đúng với số tiền người thuê phải trả.",
      "Địa chỉ đúng phường và tên đường.",
      `Ít nhất ${MIN_IMAGES} ảnh do bạn chụp đúng căn phòng này, đủ sáng để thấy rõ.`,
      "Số điện thoại gọi được.",
    ],
  },
  {
    title: "Không được đăng", icon: "alert",
    items: [
      "Ảnh lấy từ nơi khác, ảnh của phòng khác, hoặc ảnh sửa làm phòng khác thực tế.",
      "Giá thấp hơn thực tế để người thuê gọi, rồi báo giá khác.",
      "Phòng đã cho thuê. Có người thuê rồi thì bạn bấm “Báo hết phòng”.",
      "Yêu cầu chuyển tiền trước khi cho xem phòng.",
      `Nhiều tin cho cùng một phòng. Tin giống hệt tin đang có thì không gửi được, và mỗi ngày gửi tối đa ${SUBMIT_RULE.max} tin.`,
      "Lời lẽ xúc phạm, phân biệt đối xử, hoặc nội dung không liên quan tới việc cho thuê phòng.",
      "Thông tin riêng của người khác, ví dụ ảnh giấy tờ tùy thân.",
    ],
  },
  {
    title: "Tin được duyệt thế nào", icon: "check",
    items: [
      "Người quản trị đọc mọi tin mới trước khi người thuê thấy. Tin không đạt thì bị từ chối kèm lý do, bạn sửa rồi gửi lại được.",
      "Sửa giá, phí, địa chỉ, ảnh, tiêu đề, mô tả hoặc nội quy thì tin phải duyệt lại.",
      "Tin được duyệt chưa có nghĩa là phòng đã được kiểm tra tận nơi. Chỉ tin có nhãn “Đã xác minh” mới được kiểm tra.",
    ],
  },
  {
    title: "Khi tin vi phạm", icon: "shield",
    items: [
      "Người thuê báo cáo được tin sai sự thật. Người quản trị xem xét từng báo cáo, và không cho chủ trọ biết ai đã báo cáo.",
      "Tin vi phạm bị ẩn, bạn nhận được lý do. Bạn không tự hiện lại tin này được, nhưng sao chép thành tin mới, sửa cho đúng rồi gửi duyệt được.",
      "Lừa đảo hoặc vi phạm nhiều lần thì tài khoản bị khóa, và mọi tin của tài khoản đó không còn hiện với người thuê.",
    ],
  },
] as const;

export default function PostingRulesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <PageHeader title="Quy định đăng tin">Áp dụng cho mọi tin cho thuê phòng trên trang này.</PageHeader>
      <div className="mt-8 grid items-start gap-4 sm:gap-6 lg:grid-cols-2">
      {SECTIONS.map(({ title, icon, items }) => (
        <section key={title} className="card p-5 sm:p-7">
          <h2 className="flex items-center gap-3 text-xl font-bold tracking-tight"><Icon name={icon} className="size-7 text-brand" />{title}</h2>
          <ul className="mt-4 grid list-disc gap-2 pl-5 marker:text-brand">{items.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      ))}
      </div>
    </main>
  );
}
