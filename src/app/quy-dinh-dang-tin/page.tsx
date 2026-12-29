import type { Metadata } from "next";
import { MIN_IMAGES } from "@/core/listings/images";
import { SUBMIT_RULE } from "@/core/listings/submit-draft";

export const metadata: Metadata = {
  title: "Quy định đăng tin | Phòng trọ TP.HCM",
  description: "Tin phòng trọ cần có gì, điều gì không được đăng, và tin vi phạm bị xử lý thế nào.",
};

const SECTIONS = [
  {
    title: "Tin cần có",
    items: [
      "Phòng có thật, còn trống, và bạn có quyền cho thuê.",
      "Giá thuê, tiền cọc và các khoản phí đúng với số tiền người thuê phải trả.",
      "Địa chỉ đúng phường và tên đường.",
      `Ít nhất ${MIN_IMAGES} ảnh do bạn chụp đúng căn phòng này, đủ sáng để thấy rõ.`,
      "Số điện thoại gọi được.",
    ],
  },
  {
    title: "Không được đăng",
    items: [
      "Ảnh lấy từ nơi khác, ảnh của phòng khác, hoặc ảnh sửa làm phòng khác thực tế.",
      "Giá thấp hơn thực tế để người thuê gọi, rồi báo giá khác.",
      "Phòng đã cho thuê. Có người thuê rồi thì bạn bấm “Đánh dấu đã cho thuê”.",
      "Yêu cầu chuyển tiền trước khi cho xem phòng.",
      `Nhiều tin cho cùng một phòng. Tin giống hệt tin đang có thì không gửi được, và mỗi ngày gửi tối đa ${SUBMIT_RULE.max} tin.`,
      "Lời lẽ xúc phạm, phân biệt đối xử, hoặc nội dung không liên quan tới việc cho thuê phòng.",
      "Thông tin riêng của người khác, ví dụ ảnh giấy tờ tùy thân.",
    ],
  },
  {
    title: "Tin được duyệt thế nào",
    items: [
      "Người quản trị đọc mọi tin mới trước khi người thuê thấy. Tin không đạt thì bị từ chối kèm lý do, bạn sửa rồi gửi lại được.",
      "Sửa giá, phí, địa chỉ, ảnh, tiêu đề, mô tả hoặc nội quy thì tin phải duyệt lại.",
      "Tin được duyệt chưa có nghĩa là phòng đã được kiểm tra tận nơi. Chỉ tin có nhãn “Đã xác minh” mới được kiểm tra.",
    ],
  },
  {
    title: "Khi tin vi phạm",
    items: [
      "Người thuê báo cáo được tin sai sự thật. Người quản trị xem xét từng báo cáo, và không cho chủ trọ biết ai đã báo cáo.",
      "Tin vi phạm bị ẩn, bạn nhận được lý do. Bạn không tự hiện lại tin này được, nhưng sao chép thành tin mới, sửa cho đúng rồi gửi duyệt được.",
      "Lừa đảo hoặc vi phạm nhiều lần thì tài khoản bị khóa, và mọi tin của tài khoản đó không còn hiện với người thuê.",
    ],
  },
];

export default function PostingRulesPage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <h1 className="text-2xl font-bold">Quy định đăng tin</h1>
      <p className="mt-2 text-muted">Áp dụng cho mọi tin cho thuê phòng trên trang này.</p>
      {SECTIONS.map(({ title, items }) => (
        <section key={title} className="mt-8">
          <h2 className="text-lg font-bold">{title}</h2>
          <ul className="mt-2 grid list-disc gap-2 pl-5 marker:text-brand">{items.map((item) => <li key={item}>{item}</li>)}</ul>
        </section>
      ))}
    </main>
  );
}
