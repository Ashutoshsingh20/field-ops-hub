# Field Ops Hub

A comprehensive **full-stack field service operations management platform** built with Node.js, Express, SQLite, and vanilla JavaScript.

## 🚀 Features

### Backend (Node.js + Express + SQLite)
- **Robust RESTful API** with Express.js
- **SQLite database** with comprehensive schema:
  - Technicians management
  - Work orders tracking
  - Inventory management
  - Inventory transactions
  - Schedule management
- **Complex business logic**:
  - Automatic inventory updates via transactions
  - Database transactions for data integrity
  - Indexed queries for performance
  - Foreign key relationships
- **Dashboard analytics** with aggregated statistics
- **Seed data** for immediate testing

### Frontend (Vanilla JS + Modern CSS)
- **Premium dark-themed UI** with gradient effects
- **Responsive design** with mobile support
- **Real-time dashboard** with key metrics
- **Multi-view navigation**:
  - Dashboard overview
  - Work orders management
  - Technicians roster
  - Inventory tracking
  - Analytics & reports
- **Status badges** with color coding
- **Interactive tables** with hover effects
- **Modal forms** (structure in place)
- **Tab-based filtering**

## 🛠 Tech Stack

- **Backend**: Node.js, Express.js, better-sqlite3, nanoid, date-fns
- **Frontend**: Vanilla JavaScript (ES6+), CSS3, HTML5
- **Database**: SQLite (embedded, zero-config)
- **Build Tool**: Vite (for frontend dev server)

## 📦 Installation

```bash
npm install
```

## 🏃 Running

### Development (concurrent backend + frontend)
```bash
npm run dev
```

### Backend only
```bash
npm run server
```

### Frontend only
```bash
npm run client
```

## 🌐 Access

- **Frontend**: http://localhost:5173
- **API**: http://localhost:3500/api

## 📊 API Endpoints

### Technicians
- `GET /api/technicians` - List all technicians
- `POST /api/technicians` - Create technician
- `PATCH /api/technicians/:id` - Update technician

### Work Orders
- `GET /api/work-orders` - List work orders (filterable)
- `POST /api/work-orders` - Create work order
- `PATCH /api/work-orders/:id` - Update work order

### Inventory
- `GET /api/inventory` - List inventory items
- `POST /api/inventory` - Create inventory item
- `PATCH /api/inventory/:id` - Update inventory item
- `POST /api/inventory/transactions` - Record transaction
- `GET /api/inventory/transactions` - List transactions

### Analytics
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/revenue` - Get revenue metrics

## 🗄 Database Schema

### Tables
- **technicians** - Field service technicians with certifications
- **work_orders** - Client service requests with assignments
- **inventory_items** - Parts and materials tracking
- **inventory_transactions** - Stock movements log
- **schedules** - Technician availability and shifts

### Indexes
- Optimized queries on status, assignments, and dates
- Low-stock inventory tracking
- Schedule date lookups

## 🎨 UI Features

- **Dark gradient theme** with glassmorphism effects
- **Inter font** for clean typography
- **JetBrains Mono** for code/numbers
- **Smooth animations** and transitions
- **Color-coded badges** for status visualization
- **Responsive grid layouts**
- **Premium shadows** and hover effects

## 🔒 Future Enhancements

- Authentication & authorization
- Real-time WebSocket updates
- Advanced analytics charts
- Mobile app companion
- Automated scheduling
- GPS location tracking
- Invoice generation
- Customer portal

## 📄 License

MIT

---

**Built for real-world field service operations** - from HVAC to electrical, plumbing to general maintenance.
