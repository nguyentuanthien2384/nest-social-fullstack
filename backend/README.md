# Nest Social Backend (`nest-social-backend`)

RESTful API & Real-time WebSocket Server cho ứng dụng **SocialChat**, xây dựng bằng NestJS, TypeScript, Prisma ORM, PostgreSQL và Socket.IO.

## Công nghệ chính

- **Framework:** NestJS 11, TypeScript
- **Database & ORM:** PostgreSQL 16, Prisma 7 (`@prisma/adapter-pg`)
- **Authentication & Security:** Passport JWT, Google OAuth 2.0, bcrypt, `@nestjs/throttler`
- **Real-time & Events:** Socket.IO (`@nestjs/platform-socket.io`), `@nestjs/event-emitter`
- **Documentation & Healthcheck:** Swagger (`@nestjs/swagger`), Terminus (`@nestjs/terminus`)
- **Mail:** `@nestjs/mail` (hỗ trợ `file` và `smtp`)

## Kiến trúc tổng quan

```mermaid
graph TD
    Client["Client App (React / Vite)"]

    subgraph NestJS ["NestJS Backend"]
        Middleware["Logger Middleware"]
        Pipe["Validation Pipe (DTOs)"]
        Guard["JwtAuthGuard & RolesGuard"]
        Controller["REST Controllers & Socket.IO Gateway"]
        Service["Domain Services"]
        Events["Event Emitter"]

        Middleware --> Pipe --> Guard --> Controller
        Controller --> Service
        Service --> Events
    end

    Database[("PostgreSQL")]
    Prisma["Prisma ORM"]

    Service --> Prisma --> Database
    Client <-->|"HTTP / REST API"| NestJS
    Client <-->|"WebSockets (/chat)"| Controller
```

## Cấu trúc thư mục (`src/`)

- `auth/` — Đăng ký, đăng nhập JWT, Google OAuth 2.0, guards & strategies
- `users/` — Quản lý hồ sơ người dùng, upload avatar
- `posts/` — CRUD bài viết, phân trang, tìm kiếm, ảnh đính kèm
- `comments/` — Bình luận theo bài viết & sự kiện tạo thông báo
- `chat/` — Nhắn tin 1-1 và phòng chat nhóm real-time qua Socket.IO
- `notifications/` — Quản lý và đẩy thông báo real-time
- `mail/` — Gửi email chào mừng bằng HTML template
- `prisma/` — Prisma service & kết nối PostgreSQL
- `config/` — Validate biến môi trường bằng Joi
- `shared/` — Constants, decorators, filters, guards, helpers, interceptors, middleware, pipes

## Cài đặt & Khởi chạy

```bash
# 1. Cài dependencies
pnpm install

# 2. Khởi chạy PostgreSQL & Adminer bằng Docker
docker compose up -d

# 3. Chạy migration & seed dữ liệu mẫu (tùy chọn)
pnpm exec prisma migrate dev
pnpm exec tsx prisma/seed.ts

# 4. Chạy server development
pnpm run start:dev
```

- **API Base URL:** `http://localhost:3000/api/v1`
- **Swagger UI:** `http://localhost:3000/api/docs`
- **Adminer GUI:** `http://localhost:8080`
