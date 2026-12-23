# Nest Social Frontend (`nest-social-frontend`)

Giao diện web cho ứng dụng **SocialChat** (Mạng xã hội & Chat thời gian thực), xây dựng bằng React 19, TypeScript, Vite 8 và Tailwind CSS 4.

## Công nghệ chính

- **Framework & Build:** React 19, TypeScript, Vite 8
- **Styling & Icons:** Tailwind CSS 4 (`@tailwindcss/vite`), Lucide React
- **Routing:** React Router DOM 7
- **State Management:** Zustand (có `persist`)
- **HTTP & Real-time:** Axios (interceptor JWT & bóc tách envelope), Socket.IO Client (`/chat`)
- **Utilities:** Day.js, `openapi-typescript`

## Tính năng chính

- **Xác thực:** Đăng ký, đăng nhập JWT, bảo vệ route (`ProtectedRoute` / `PublicRoute`).
- **Newsfeed:** Xem danh sách bài viết phân trang con trỏ (cursor pagination), tìm kiếm, tạo bài viết kèm nhiều ảnh, xóa bài viết theo quyền.
- **Bình luận:** Thêm, tải thêm và xóa bình luận ngay dưới bài viết.
- **Hồ sơ người dùng:** Xem và cập nhật thông tin cá nhân, upload ảnh đại diện, xem trang cá nhân thành viên khác.
- **Chat real-time:** Nhắn tin 1-1 và phòng chat nhóm qua Socket.IO (`/chat`), danh sách hội thoại, danh bạ người dùng, đánh dấu đã đọc.
- **Thông báo real-time:** Chuông thông báo nhận sự kiện bình luận mới theo thời gian thực và toast thông báo toàn cục.

## Cấu trúc thư mục (`src/`)

- `api/` — Các hàm gọi REST API theo từng domain (`auth`, `users`, `posts`, `comments`, `chat`, `notifications`)
- `components/` — Components tái sử dụng tách theo nhóm (`common`, `layout`, `auth`, `posts`, `chat`)
- `pages/` — Các trang chính (`LoginPage`, `RegisterPage`, `FeedPage`, `ChatPage`, `ProfilePage`, `UserProfilePage`)
- `services/` — Khởi tạo Axios client (`api.ts`) và Socket.IO singleton (`socket.ts`)
- `stores/` — Zustand stores (`auth`, `chat`, `notification`, `toast`)
- `types/` — Kiểu dữ liệu TypeScript và types sinh từ OpenAPI
- `utils/` — Helper định dạng thời gian (`format.ts`) và chuẩn hóa URL ảnh (`media.ts`)

## Cấu hình biến môi trường

Sao chép `.env.example` thành `.env`:

```bash
cp .env.example .env
```

```env
VITE_API_URL=http://localhost:3000/api/v1
VITE_WS_URL=http://localhost:3000/chat
VITE_ASSET_URL=http://localhost:3000
```

## Cài đặt & Khởi chạy

```bash
# Cài dependencies
pnpm install

# Chạy môi trường development (http://localhost:5173)
pnpm run dev

# Kiểm tra lint
pnpm run lint

# Build production
pnpm run build

# Xem trước bản build production
pnpm run preview
```

> Lưu ý: Thành phần `QuickFillBar` (tài khoản kiểm thử nhanh trên trang đăng nhập) chỉ hiển thị khi chạy ở môi trường development (`import.meta.env.DEV`).
