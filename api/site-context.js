// api/site-context.js — SINH TỰ ĐỘNG bởi _build.py từ dữ liệu thật
// (sitemap + số bài học). KHÔNG sửa tay — sửa _build.py rồi chạy lại.
// chat.js import danh sách này để AI luôn biết mục nào đã có.
export const SITE_SECTIONS = [
  {
    "name": "Trang chủ",
    "url": "/",
    "status": "available"
  },
  {
    "name": "Bài xếp lớp",
    "url": "/bai-xep-lop.html",
    "status": "available",
    "note": "giới thiệu và dẫn vào bài kiểm tra trình độ thật"
  },
  {
    "name": "English Level Check — kiểm tra trình độ",
    "url": "/tro-choi/english-level-check.html",
    "status": "available"
  },
  {
    "name": "Trình độ A1",
    "url": "/trinh-do/a1.html",
    "status": "available",
    "lessons": 20,
    "note": "hai lộ trình: 10 bài A1 tổng quát + 10 bài Kingdom English (học qua Kinh Thánh), mỗi lộ trình có bài kiểm tra cuối cấp riêng"
  },
  {
    "name": "Trình độ A2",
    "url": "/trinh-do/a2.html",
    "status": "available",
    "lessons": 20,
    "note": "hai lộ trình: 10 bài A2 tổng quát + 10 bài Kingdom English (học qua Kinh Thánh), mỗi lộ trình có bài kiểm tra cuối cấp riêng"
  },
  {
    "name": "Trình độ B1",
    "url": "/trinh-do/b1.html",
    "status": "available",
    "lessons": 20,
    "note": "hai lộ trình: 8 bài B1 tổng quát + 12 bài Kingdom English (học qua Kinh Thánh)"
  },
  {
    "name": "Trình độ B2",
    "url": "/trinh-do/b2.html",
    "status": "available",
    "lessons": 14,
    "note": "hai lộ trình: 8 bài B2 tổng quát + 6 bài Kingdom English (học qua Kinh Thánh)"
  },
  {
    "name": "Trình độ C1",
    "url": "/trinh-do/c1.html",
    "status": "available",
    "lessons": 16,
    "note": "hai lộ trình: 8 bài C1 tổng quát + 8 bài Kingdom English (học qua Kinh Thánh), mỗi lộ trình có bài kiểm tra cuối cấp riêng"
  },
  {
    "name": "Trình độ C2",
    "url": "/trinh-do/c2.html",
    "status": "available",
    "lessons": 16,
    "note": "hai lộ trình: 8 bài C2 tổng quát + 8 bài Kingdom English (học qua Kinh Thánh), mỗi lộ trình có bài kiểm tra cuối cấp riêng"
  },
  {
    "name": "Lộ trình học (bắt đầu ở đây)",
    "url": "/lo-trinh.html",
    "status": "available",
    "note": "trang bắt đầu duy nhất: kiểm tra trình độ, bắt đầu đúng cấp, thứ tự học A1-C2 và theo dõi tiến độ"
  },
  {
    "name": "Học với David (học 1 kèm 1)",
    "url": "/hoc-voi-david.html",
    "status": "available",
    "note": "lớp học 1 kèm 1 với David; học phí và lịch học trao đổi sau khi đánh giá trình độ"
  },
  {
    "name": "Theo kỹ năng (Nghe, Nói, Đọc, Viết)",
    "url": "/ky-nang/",
    "status": "available"
  },
  {
    "name": "Luyện nói shadowing",
    "url": "/ky-nang/luyen-noi.html",
    "status": "available",
    "note": "12 bài shadowing A2-C1: nghe giọng mẫu, ghi âm giọng của bạn ngay trên trình duyệt, nghe so sánh A/B; bản ghi không tải lên máy chủ, không chấm điểm AI"
  },
  {
    "name": "Luyện thi (IELTS, TOEIC, PTE, TOEFL, VSTEP)",
    "url": "/luyen-thi/",
    "status": "available"
  },
  {
    "name": "Đề luyện tập TOEIC/IELTS/PTE",
    "url": "/luyen-thi/",
    "status": "available",
    "note": "24 đề luyện tập tự biên soạn, 8 đề mỗi kỳ thi (TOEIC 20 câu/đề mục tiêu khoảng 450-750, IELTS Reading 15 câu/đề band 5.5-7.0, PTE 15 câu/đề mục tiêu khoảng 50-70) tại /luyen-thi/toeic/de-01.html tới de-08.html và tương tự cho ielts/pte; chấm điểm thô + giải thích trên trang, không phải đề thi thật, không quy đổi ra điểm thi chính thức"
  },
  {
    "name": "Trẻ em",
    "url": "/tre-em.html",
    "status": "available"
  },
  {
    "name": "Tiếng Anh công việc",
    "url": "/cong-viec.html",
    "status": "available"
  },
  {
    "name": "Du học",
    "url": "/du-hoc.html",
    "status": "available"
  },
  {
    "name": "Sách học & tài nguyên miễn phí",
    "url": "/sach/",
    "status": "available"
  },
  {
    "name": "Sổ tay lỗi sai",
    "url": "/so-tay-loi-sai.html",
    "status": "available",
    "note": "câu trả lời sai trong bài tập được lưu trên trình duyệt để ôn lại"
  },
  {
    "name": "Sách học",
    "url": "/sach/",
    "status": "available"
  },
  {
    "name": "Trò chơi & Công cụ",
    "url": "/tro-choi/",
    "status": "available",
    "tools": 21
  },
  {
    "name": "Trò chuyện AI",
    "url": "/tro-chuyen-ai.html",
    "status": "available"
  },
  {
    "name": "Tra từ bằng AI",
    "url": "/cong-cu/tu-vung.html",
    "status": "available"
  },
  {
    "name": "Chữa bài viết bằng AI",
    "url": "/cong-cu/viet.html",
    "status": "available"
  }
];
