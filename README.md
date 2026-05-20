# Ghana SCM — Supply Chain Management System

A full-featured Supply Chain Management System built with **React + Vite + Supabase + Tailwind CSS**.

## Modules

| Module | Features |
|--------|----------|
| **Dashboard** | KPI cards, order trends, inventory status charts |
| **Suppliers** | Full CRUD — add, edit, delete, status management |
| **Purchase Orders** | Create POs with line items, track status (Draft → Delivered) |
| **Inventory** | Stock levels per product/warehouse, low-stock alerts |
| **Warehouses** | Warehouse management with location and capacity |
| **Shipments** | Inbound/outbound tracking with status updates |
| **Reports** | PDF & Excel exports, analytics charts |

## Tech Stack

- **Frontend**: React 18, Vite 4, Tailwind CSS 3
- **Backend**: Supabase (PostgreSQL + Auth)
- **Charts**: Recharts
- **Exports**: jsPDF, SheetJS (xlsx)
- **Icons**: Lucide React

## Setup

### 1. Clone the repo
```bash
git clone https://github.com/ghboy1/Ghana_SCM.git
cd Ghana_SCM
npm install
```

### 2. Set up Supabase
1. Create a new project at [supabase.com](https://supabase.com)
2. Run `supabase_schema.sql` in the Supabase SQL Editor
3. Create a `.env.local` file:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Run locally
```bash
npm run dev
```

### 4. Deploy to GitHub Pages
Add repository secrets:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Then push to `main` — GitHub Actions will build and deploy automatically.

## Built by Prime/hr — Ghana
