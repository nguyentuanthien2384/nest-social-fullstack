# Nest Social Fullstack (SocialChat)

Ứng dụng Mạng xã hội & Chat thời gian thực (Real-time Social Media & Chat App) với kiến trúc tách riêng Backend và Frontend.

## Cấu trúc thư mục

```text
nest-social-fullstack/
├── backend/     # NestJS 11, TypeScript, Prisma 7, PostgreSQL, Socket.IO, Swagger
└── frontend/    # React 19, TypeScript, Vite 8, Tailwind CSS 4, Zustand, Socket.IO Client
```

## Khởi chạy nhanh

### 1. Backend (`backend/`)

```bash
cd backend
pnpm install
docker compose up -d
pnpm exec prisma migrate dev
pnpm run start:dev
```

- API Base URL: `http://localhost:3000/api/v1`
- Swagger UI: `http://localhost:3000/api/docs`

### 2. Frontend (`frontend/`)

```bash
cd frontend
pnpm install
cp .env.example .env
pnpm run dev
```

