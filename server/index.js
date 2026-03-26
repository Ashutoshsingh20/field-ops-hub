import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import { nanoid } from 'nanoid';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 3500;

// Middleware
app.use(cors());
app.use(express.json());

// Database initialization
const db = new Database(join(__dirname, 'fieldops.db'));

// Schema creation
db.exec(`
  CREATE TABLE IF NOT EXISTS technicians (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    specialty TEXT,
    status TEXT DEFAULT 'available',
    certification_level TEXT,
    hourly_rate REAL,
    created_at INTEGER DEFAULT (strftime('%s', 'now'))
  );

  CREATE TABLE IF NOT EXISTS work_orders (
    id TEXT PRIMARY KEY,
    client_name TEXT NOT NULL,
    client_email TEXT,
    client_phone TEXT,
    service_type TEXT NOT NULL,
    priority TEXT DEFAULT 'medium',
    status TEXT DEFAULT 'pending',
    assigned_technician_id TEXT,
    scheduled_start INTEGER,
    scheduled_end INTEGER,
    location_address TEXT,
    location_lat REAL,
    location_lng REAL,
    description TEXT,
    estimated_cost REAL,
    actual_cost REAL,
    parts_used TEXT,
    completion_notes TEXT,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    completed_at INTEGER,
    FOREIGN KEY (assigned_technician_id) REFERENCES technicians(id)
  );

  CREATE TABLE IF NOT EXISTS inventory_items (
    id TEXT PRIMARY KEY,
    part_number TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    category TEXT,
    quantity INTEGER DEFAULT 0,
    min_stock_level INTEGER DEFAULT 10,
    unit_cost REAL,
    supplier TEXT,
    location_warehouse TEXT,
    last_restock_date INTEGER,
    created_at INTEGER DEFAULT (strftime('%s', 'now'))
  );

  CREATE TABLE IF NOT EXISTS inventory_transactions (
    id TEXT PRIMARY KEY,
    item_id TEXT NOT NULL,
    work_order_id TEXT,
    transaction_type TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    technician_id TEXT,
    notes TEXT,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (item_id) REFERENCES inventory_items(id),
    FOREIGN KEY (work_order_id) REFERENCES work_orders(id),
    FOREIGN KEY (technician_id) REFERENCES technicians(id)
  );

  CREATE TABLE IF NOT EXISTS schedules (
    id TEXT PRIMARY KEY,
    technician_id TEXT NOT NULL,
    date TEXT NOT NULL,
    start_time INTEGER NOT NULL,
    end_time INTEGER NOT NULL,
    schedule_type TEXT DEFAULT 'work',
    notes TEXT,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    FOREIGN KEY (technician_id) REFERENCES technicians(id)
  );

  CREATE INDEX IF NOT EXISTS idx_work_orders_status ON work_orders(status);
  CREATE INDEX IF NOT EXISTS idx_work_orders_technician ON work_orders(assigned_technician_id);
  CREATE INDEX IF NOT EXISTS idx_inventory_low_stock ON inventory_items(quantity);
  CREATE INDEX IF NOT EXISTS idx_schedules_date ON schedules(date);
`);

// Seed data
const seedData = () => {
  const techCount = db.prepare('SELECT COUNT(*) as count FROM technicians').get();
  if (techCount.count === 0) {
    const technicianSeed = db.prepare(`
      INSERT INTO technicians (id, name, email, phone, specialty, status, certification_level, hourly_rate)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const technicians = [
      [nanoid(10), 'Marcus Rodriguez', 'marcus.r@fieldops.com', '+1-555-0101', 'HVAC', 'available', 'Senior', 75.00],
      [nanoid(10), 'Sarah Chen', 'sarah.c@fieldops.com', '+1-555-0102', 'Electrical', 'on_job', 'Expert', 85.00],
      [nanoid(10), 'David Thompson', 'david.t@fieldops.com', '+1-555-0103', 'Plumbing', 'available', 'Mid-Level', 60.00],
      [nanoid(10), 'Emily Watson', 'emily.w@fieldops.com', '+1-555-0104', 'General Maintenance', 'off_duty', 'Junior', 45.00],
      [nanoid(10), 'James Park', 'james.p@fieldops.com', '+1-555-0105', 'HVAC', 'available', 'Expert', 90.00]
    ];

    technicians.forEach(tech => technicianSeed.run(...tech));

    const inventorySeed = db.prepare(`
      INSERT INTO inventory_items (id, part_number, name, category, quantity, min_stock_level, unit_cost, supplier, location_warehouse)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const items = [
      [nanoid(10), 'HVAC-FILT-001', 'Air Filter 20x25x1', 'HVAC Filters', 45, 20, 12.50, 'FilterPro Inc', 'Warehouse A'],
      [nanoid(10), 'ELEC-WIRE-122', 'Copper Wire 12AWG', 'Electrical', 12, 15, 45.00, 'ElectroSupply Co', 'Warehouse B'],
      [nanoid(10), 'PLUMB-PVC-034', 'PVC Pipe 2 inch', 'Plumbing', 8, 10, 8.75, 'PlumbMaster', 'Warehouse A'],
      [nanoid(10), 'HVAC-COMP-500', 'Compressor Motor 3HP', 'HVAC Components', 3, 5, 425.00, 'HVAC Distributors', 'Warehouse C'],
      [nanoid(10), 'ELEC-PANEL-220', 'Circuit Breaker Panel', 'Electrical', 6, 8, 175.00, 'ElectroSupply Co', 'Warehouse B'],
      [nanoid(10), 'PLUMB-VALVE-088', 'Ball Valve 1/2 inch', 'Plumbing', 32, 25, 15.50, 'PlumbMaster', 'Warehouse A']
    ];

    items.forEach(item => inventorySeed.run(...item));

    console.log('✓ Database seeded with initial data');
  }
};

seedData();

// ============= API ROUTES =============

// TECHNICIANS
app.get('/api/technicians', (req, res) => {
  const { status } = req.query;
  let query = 'SELECT * FROM technicians';
  const params = [];
  
  if (status) {
    query += ' WHERE status = ?';
    params.push(status);
  }
  
  query += ' ORDER BY name';
  
  const technicians = db.prepare(query).all(...params);
  res.json(technicians);
});

app.post('/api/technicians', (req, res) => {
  const { name, email, phone, specialty, certification_level, hourly_rate } = req.body;
  
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }
  
  const id = nanoid(10);
  
  try {
    const stmt = db.prepare(`
      INSERT INTO technicians (id, name, email, phone, specialty, certification_level, hourly_rate)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(id, name, email, phone || null, specialty || null, certification_level || 'Junior', hourly_rate || 50.00);
    
    const technician = db.prepare('SELECT * FROM technicians WHERE id = ?').get(id);
    res.status(201).json(technician);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/technicians/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  
  const allowedFields = ['name', 'email', 'phone', 'specialty', 'status', 'certification_level', 'hourly_rate'];
  const setClauses = [];
  const values = [];
  
  Object.keys(updates).forEach(key => {
    if (allowedFields.includes(key)) {
      setClauses.push(`${key} = ?`);
      values.push(updates[key]);
    }
  });
  
  if (setClauses.length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }
  
  values.push(id);
  
  try {
    const stmt = db.prepare(`UPDATE technicians SET ${setClauses.join(', ')} WHERE id = ?`);
    stmt.run(...values);
    
    const technician = db.prepare('SELECT * FROM technicians WHERE id = ?').get(id);
    res.json(technician);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// WORK ORDERS
app.get('/api/work-orders', (req, res) => {
  const { status, technician_id, priority } = req.query;
  
  let query = `
    SELECT wo.*, t.name as technician_name 
    FROM work_orders wo
    LEFT JOIN technicians t ON wo.assigned_technician_id = t.id
    WHERE 1=1
  `;
  const params = [];
  
  if (status) {
    query += ' AND wo.status = ?';
    params.push(status);
  }
  
  if (technician_id) {
    query += ' AND wo.assigned_technician_id = ?';
    params.push(technician_id);
  }
  
  if (priority) {
    query += ' AND wo.priority = ?';
    params.push(priority);
  }
  
  query += ' ORDER BY wo.created_at DESC';
  
  const orders = db.prepare(query).all(...params);
  res.json(orders);
});

app.post('/api/work-orders', (req, res) => {
  const {
    client_name,
    client_email,
    client_phone,
    service_type,
    priority,
    assigned_technician_id,
    scheduled_start,
    scheduled_end,
    location_address,
    location_lat,
    location_lng,
    description,
    estimated_cost
  } = req.body;
  
  if (!client_name || !service_type) {
    return res.status(400).json({ error: 'Client name and service type are required' });
  }
  
  const id = nanoid(10);
  
  try {
    const stmt = db.prepare(`
      INSERT INTO work_orders (
        id, client_name, client_email, client_phone, service_type, priority,
        assigned_technician_id, scheduled_start, scheduled_end, location_address,
        location_lat, location_lng, description, estimated_cost
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id, client_name, client_email || null, client_phone || null, service_type,
      priority || 'medium', assigned_technician_id || null, scheduled_start || null,
      scheduled_end || null, location_address || null, location_lat || null,
      location_lng || null, description || null, estimated_cost || null
    );
    
    const order = db.prepare('SELECT * FROM work_orders WHERE id = ?').get(id);
    res.status(201).json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/work-orders/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  
  const allowedFields = [
    'client_name', 'client_email', 'client_phone', 'service_type', 'priority', 'status',
    'assigned_technician_id', 'scheduled_start', 'scheduled_end', 'location_address',
    'location_lat', 'location_lng', 'description', 'estimated_cost', 'actual_cost',
    'parts_used', 'completion_notes', 'completed_at'
  ];
  
  const setClauses = [];
  const values = [];
  
  Object.keys(updates).forEach(key => {
    if (allowedFields.includes(key)) {
      setClauses.push(`${key} = ?`);
      values.push(updates[key]);
    }
  });
  
  if (setClauses.length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }
  
  values.push(id);
  
  try {
    const stmt = db.prepare(`UPDATE work_orders SET ${setClauses.join(', ')} WHERE id = ?`);
    stmt.run(...values);
    
    const order = db.prepare('SELECT * FROM work_orders WHERE id = ?').get(id);
    res.json(order);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// INVENTORY
app.get('/api/inventory', (req, res) => {
  const { low_stock, category } = req.query;
  
  let query = 'SELECT * FROM inventory_items WHERE 1=1';
  const params = [];
  
  if (low_stock === 'true') {
    query += ' AND quantity <= min_stock_level';
  }
  
  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }
  
  query += ' ORDER BY name';
  
  const items = db.prepare(query).all(...params);
  res.json(items);
});

app.post('/api/inventory', (req, res) => {
  const {
    part_number,
    name,
    category,
    quantity,
    min_stock_level,
    unit_cost,
    supplier,
    location_warehouse
  } = req.body;
  
  if (!part_number || !name) {
    return res.status(400).json({ error: 'Part number and name are required' });
  }
  
  const id = nanoid(10);
  
  try {
    const stmt = db.prepare(`
      INSERT INTO inventory_items (
        id, part_number, name, category, quantity, min_stock_level, unit_cost, supplier, location_warehouse
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    stmt.run(
      id, part_number, name, category || null, quantity || 0, min_stock_level || 10,
      unit_cost || 0, supplier || null, location_warehouse || null
    );
    
    const item = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id);
    res.status(201).json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/inventory/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  
  const allowedFields = [
    'part_number', 'name', 'category', 'quantity', 'min_stock_level',
    'unit_cost', 'supplier', 'location_warehouse', 'last_restock_date'
  ];
  
  const setClauses = [];
  const values = [];
  
  Object.keys(updates).forEach(key => {
    if (allowedFields.includes(key)) {
      setClauses.push(`${key} = ?`);
      values.push(updates[key]);
    }
  });
  
  if (setClauses.length === 0) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }
  
  values.push(id);
  
  try {
    const stmt = db.prepare(`UPDATE inventory_items SET ${setClauses.join(', ')} WHERE id = ?`);
    stmt.run(...values);
    
    const item = db.prepare('SELECT * FROM inventory_items WHERE id = ?').get(id);
    res.json(item);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// INVENTORY TRANSACTIONS
app.post('/api/inventory/transactions', (req, res) => {
  const { item_id, work_order_id, transaction_type, quantity, technician_id, notes } = req.body;
  
  if (!item_id || !transaction_type || !quantity) {
    return res.status(400).json({ error: 'Item ID, transaction type, and quantity are required' });
  }
  
  const id = nanoid(10);
  
  try {
    db.prepare('BEGIN').run();
    
    // Record transaction
    const transactionStmt = db.prepare(`
      INSERT INTO inventory_transactions (id, item_id, work_order_id, transaction_type, quantity, technician_id, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    transactionStmt.run(id, item_id, work_order_id || null, transaction_type, quantity, technician_id || null, notes || null);
    
    // Update inventory quantity
    const quantityChange = transaction_type === 'restock' ? quantity : -quantity;
    const updateStmt = db.prepare('UPDATE inventory_items SET quantity = quantity + ? WHERE id = ?');
    updateStmt.run(quantityChange, item_id);
    
    db.prepare('COMMIT').run();
    
    const transaction = db.prepare('SELECT * FROM inventory_transactions WHERE id = ?').get(id);
    res.status(201).json(transaction);
  } catch (error) {
    db.prepare('ROLLBACK').run();
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/inventory/transactions', (req, res) => {
  const { item_id, work_order_id } = req.query;
  
  let query = `
    SELECT t.*, i.name as item_name, tech.name as technician_name
    FROM inventory_transactions t
    LEFT JOIN inventory_items i ON t.item_id = i.id
    LEFT JOIN technicians tech ON t.technician_id = tech.id
    WHERE 1=1
  `;
  const params = [];
  
  if (item_id) {
    query += ' AND t.item_id = ?';
    params.push(item_id);
  }
  
  if (work_order_id) {
    query += ' AND t.work_order_id = ?';
    params.push(work_order_id);
  }
  
  query += ' ORDER BY t.created_at DESC LIMIT 100';
  
  const transactions = db.prepare(query).all(...params);
  res.json(transactions);
});

// DASHBOARD ANALYTICS
app.get('/api/dashboard/stats', (req, res) => {
  try {
    const stats = {
      total_technicians: db.prepare('SELECT COUNT(*) as count FROM technicians').get().count,
      available_technicians: db.prepare('SELECT COUNT(*) as count FROM technicians WHERE status = ?').get('available').count,
      active_work_orders: db.prepare('SELECT COUNT(*) as count FROM work_orders WHERE status IN (?, ?)').get('pending', 'in_progress').count,
      completed_today: db.prepare('SELECT COUNT(*) as count FROM work_orders WHERE status = ? AND completed_at >= ?').get('completed', Math.floor(Date.now() / 1000) - 86400).count,
      low_stock_items: db.prepare('SELECT COUNT(*) as count FROM inventory_items WHERE quantity <= min_stock_level').get().count,
      total_inventory_value: db.prepare('SELECT SUM(quantity * unit_cost) as total FROM inventory_items').get().total || 0
    };
    
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/dashboard/revenue', (req, res) => {
  try {
    const revenue = {
      today: db.prepare('SELECT COALESCE(SUM(actual_cost), 0) as total FROM work_orders WHERE completed_at >= ?').get(Math.floor(Date.now() / 1000) - 86400).total,
      this_week: db.prepare('SELECT COALESCE(SUM(actual_cost), 0) as total FROM work_orders WHERE completed_at >= ?').get(Math.floor(Date.now() / 1000) - 604800).total,
      this_month: db.prepare('SELECT COALESCE(SUM(actual_cost), 0) as total FROM work_orders WHERE completed_at >= ?').get(Math.floor(Date.now() / 1000) - 2592000).total
    };
    
    res.json(revenue);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Field Ops Hub API running on http://localhost:${PORT}`);
  console.log(`📊 Database initialized at ${join(__dirname, 'fieldops.db')}`);
});
