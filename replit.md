# RestaurantOS — Restaurant POS & Management SaaS

## Overview

Full-stack Restaurant POS SaaS platform for Indian restaurant owners (cafes, QSRs, cloud kitchens). Built as a pnpm monorepo with React frontend and Express backend.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Frontend**: React + Vite + Tailwind CSS (shadcn/ui) — `artifacts/restaurant-pos`
- **Backend**: Express 5 — `artifacts/api-server`
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Node.js version**: 24

## Features

- POS Billing (cart, payment modes: Cash/UPI/Card, printable receipt)
- Menu Management (add/edit/delete items, categories: Veg/Non-Veg/Beverages)
- Inventory Management (track stock, low-stock alerts)
- Dashboard (today's sales, orders, top items, weekly summary)
- Reports (daily sales report, item-wise report with charts)
- Auth (admin@restaurant.com / admin123)

## DB Schema

- `menu_items` — food items with price, category, availability, stock
- `orders` — completed orders with payment mode, totals
- `order_items` — line items per order
- `inventory` — ingredient/item stock tracking

## Key Commands

- `pnpm run typecheck` — full typecheck
- `pnpm run build` — typecheck + build
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas
- `pnpm --filter @workspace/db run push` — push DB schema changes
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/restaurant-pos run dev` — run frontend locally

## API Routes

- `GET/POST /api/menu` — list/create menu items
- `GET/PATCH/DELETE /api/menu/:id`
- `GET/POST /api/orders`
- `GET /api/orders/:id`
- `GET/POST /api/inventory`
- `PATCH/DELETE /api/inventory/:id`
- `GET /api/dashboard/summary`
- `GET /api/reports/daily`
- `GET /api/reports/items`
