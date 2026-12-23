# Nest Social Fullstack (SocialChat)

Ứng dụng Mạng xã hội & Chat thời gian thực (Real-time Social Media & Chat App) với kiến trúc tách riêng Backend và Frontend.

## Cấu trúc thư mục

```text
nest-social-fullstack/
├── .github/workflows/ci.yml  # GitHub Actions CI (lint, test, build)
├── docker-compose.yml        # Chạy fullstack (PostgreSQL, Adminer, Backend, Frontend)
├── backend/                  # NestJS 11, TypeScript, Prisma 7, PostgreSQL, Socket.IO, Swagger
└── frontend/                 # React 19, TypeScript, Vite 8, Tailwind CSS 4, Zustand, Vitest
```

## Khởi chạy nhanh

### Cách 1: Chạy fullstack bằng Docker Compose

```bash
docker compose up --build -d
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3000/api/v1`
- Health Check: `http://localhost:3000/api/health`
- Swagger UI: `http://localhost:3000/api/docs`
- Adminer: `http://localhost:8080`

### Cách 2: Chạy thủ công khi phát triển local

#### 1. Backend (`backend/`)

```bash
cd backend
pnpm install
cp .env.example .env
docker compose up -d
pnpm exec prisma migrate dev
pnpm run start:dev
```

#### 2. Frontend (`frontend/`)

```bash
cd frontend
pnpm install
cp .env.example .env
pnpm run dev
```

## Kiểm thử (Testing)

```bash
# Backend
cd backend
pnpm run test
pnpm run test:e2e

# Frontend
cd frontend
pnpm run test
```

## CI/CD

Mọi thao tác push hoặc Pull Request vào nhánh `main`/`master` sẽ tự động chạy pipeline [ci.yml](./.github/workflows/ci.yml) để kiểm tra `lint`, `test` và `build` cho cả Frontend và Backend (kèm PostgreSQL service cho E2E tests).
