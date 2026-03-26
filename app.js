const API_BASE = 'http://localhost:3500/api';

class FieldOpsApp {
  constructor() {
    this.currentView = 'dashboard';
    this.workOrderStatus = 'all';
    this.init();
  }

  async init() {
    this.setupNavigation();
    this.setupWorkOrderTabs();
    await this.loadDashboard();
  }

  setupNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', () => {
        document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        
        const view = item.dataset.view;
        this.switchView(view);
      });
    });
  }

  setupWorkOrderTabs() {
    const tabs = document.querySelectorAll('#work-order-tabs .tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this.workOrderStatus = tab.dataset.status;
        this.loadWorkOrders();
      });
    });
  }

  switchView(view) {
    document.querySelectorAll('[id$="-view"]').forEach(v => v.classList.add('hidden'));
    document.getElementById(`${view}-view`).classList.remove('hidden');
    this.currentView = view;

    switch(view) {
      case 'dashboard':
        this.loadDashboard();
        break;
      case 'work-orders':
        this.loadWorkOrders();
        break;
      case 'technicians':
        this.loadTechnicians();
        break;
      case 'inventory':
        this.loadInventory();
        break;
      case 'analytics':
        this.loadAnalytics();
        break;
    }
  }

  async loadDashboard() {
    try {
      const [stats, orders, inventory] = await Promise.all([
        fetch(`${API_BASE}/dashboard/stats`).then(r => r.json()),
        fetch(`${API_BASE}/work-orders?status=pending`).then(r => r.json()),
        fetch(`${API_BASE}/inventory?low_stock=true`).then(r => r.json())
      ]);

      this.renderStats(stats);
      this.renderRecentOrders(orders.slice(0, 5));
      this.renderLowStock(inventory);
    } catch (error) {
      console.error('Dashboard load error:', error);
    }
  }

  renderStats(stats) {
    const container = document.getElementById('stats-container');
    container.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total Technicians</div>
        <div class="stat-value">${stats.total_technicians}</div>
        <div class="stat-change positive">↑ ${stats.available_technicians} available</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Active Work Orders</div>
        <div class="stat-value">${stats.active_work_orders}</div>
        <div class="stat-change positive">↑ ${stats.completed_today} completed today</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Low Stock Alerts</div>
        <div class="stat-value">${stats.low_stock_items}</div>
        <div class="stat-change ${stats.low_stock_items > 0 ? 'negative' : 'positive'}">
          ${stats.low_stock_items > 0 ? '⚠ Restock needed' : '✓ All stocked'}
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Total Inventory Value</div>
        <div class="stat-value">$${this.formatNumber(stats.total_inventory_value)}</div>
        <div class="stat-change positive">↑ Well stocked</div>
      </div>
    `;
  }

  renderRecentOrders(orders) {
    const container = document.getElementById('recent-orders-container');
    
    if (orders.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📋</div>
          <p>No pending work orders</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Client</th>
            <th>Service Type</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Technician</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${orders.map(order => `
            <tr>
              <td><strong>${order.client_name}</strong></td>
              <td>${order.service_type}</td>
              <td><span class="badge badge-${this.getPriorityClass(order.priority)}">${order.priority}</span></td>
              <td><span class="badge badge-${this.getStatusClass(order.status)}">${order.status.replace('_', ' ')}</span></td>
              <td>${order.technician_name || 'Unassigned'}</td>
              <td>
                <button class="btn btn-secondary" onclick="app.viewWorkOrder('${order.id}')">View</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  renderLowStock(items) {
    const container = document.getElementById('low-stock-container');
    
    if (items.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">✓</div>
          <p>All inventory items are well stocked</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Part Number</th>
            <th>Name</th>
            <th>Current Stock</th>
            <th>Min Level</th>
            <th>Warehouse</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td><code style="color: var(--secondary);">${item.part_number}</code></td>
              <td><strong>${item.name}</strong></td>
              <td><span class="badge badge-danger">${item.quantity}</span></td>
              <td>${item.min_stock_level}</td>
              <td>${item.location_warehouse || 'N/A'}</td>
              <td>
                <button class="btn btn-warning" onclick="app.restockItem('${item.id}')">Restock</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  async loadWorkOrders() {
    try {
      const url = this.workOrderStatus === 'all' 
        ? `${API_BASE}/work-orders` 
        : `${API_BASE}/work-orders?status=${this.workOrderStatus}`;
      
      const orders = await fetch(url).then(r => r.json());
      this.renderWorkOrdersTable(orders);
    } catch (error) {
      console.error('Work orders load error:', error);
    }
  }

  renderWorkOrdersTable(orders) {
    const container = document.getElementById('work-orders-table-container');
    
    if (orders.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📋</div>
          <p>No work orders found</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Client</th>
            <th>Service Type</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Technician</th>
            <th>Cost</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${orders.map(order => `
            <tr>
              <td><code style="color: var(--secondary);">${order.id.substring(0, 8)}</code></td>
              <td>
                <strong>${order.client_name}</strong><br>
                <small style="color: var(--gray);">${order.client_email || ''}</small>
              </td>
              <td>${order.service_type}</td>
              <td><span class="badge badge-${this.getPriorityClass(order.priority)}">${order.priority}</span></td>
              <td><span class="badge badge-${this.getStatusClass(order.status)}">${order.status.replace('_', ' ')}</span></td>
              <td>${order.technician_name || '<em style="color: var(--gray);">Unassigned</em>'}</td>
              <td>${order.actual_cost ? '$' + order.actual_cost : order.estimated_cost ? '$' + order.estimated_cost + ' (est)' : 'TBD'}</td>
              <td>
                <button class="btn btn-secondary" onclick="app.editWorkOrder('${order.id}')">Edit</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  async loadTechnicians() {
    try {
      const technicians = await fetch(`${API_BASE}/technicians`).then(r => r.json());
      this.renderTechniciansTable(technicians);
    } catch (error) {
      console.error('Technicians load error:', error);
    }
  }

  renderTechniciansTable(technicians) {
    const container = document.getElementById('technicians-table-container');
    
    if (technicians.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">👷</div>
          <p>No technicians found</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Specialty</th>
            <th>Certification</th>
            <th>Status</th>
            <th>Hourly Rate</th>
            <th>Contact</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${technicians.map(tech => `
            <tr>
              <td><strong>${tech.name}</strong></td>
              <td>${tech.specialty || 'General'}</td>
              <td><span class="badge badge-info">${tech.certification_level}</span></td>
              <td><span class="badge badge-${this.getTechStatusClass(tech.status)}">${tech.status.replace('_', ' ')}</span></td>
              <td>$${tech.hourly_rate}/hr</td>
              <td>
                ${tech.email}<br>
                <small style="color: var(--gray);">${tech.phone || ''}</small>
              </td>
              <td>
                <button class="btn btn-secondary" onclick="app.editTechnician('${tech.id}')">Edit</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  async loadInventory() {
    try {
      const items = await fetch(`${API_BASE}/inventory`).then(r => r.json());
      this.renderInventoryTable(items);
    } catch (error) {
      console.error('Inventory load error:', error);
    }
  }

  renderInventoryTable(items) {
    const container = document.getElementById('inventory-table-container');
    
    if (items.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📦</div>
          <p>No inventory items found</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Part Number</th>
            <th>Name</th>
            <th>Category</th>
            <th>Stock</th>
            <th>Min Level</th>
            <th>Unit Cost</th>
            <th>Warehouse</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td><code style="color: var(--secondary);">${item.part_number}</code></td>
              <td><strong>${item.name}</strong></td>
              <td>${item.category || 'N/A'}</td>
              <td>
                <span class="badge badge-${item.quantity <= item.min_stock_level ? 'danger' : 'success'}">
                  ${item.quantity}
                </span>
              </td>
              <td>${item.min_stock_level}</td>
              <td>$${item.unit_cost}</td>
              <td>${item.location_warehouse || 'N/A'}</td>
              <td>
                <button class="btn btn-warning" onclick="app.restockItem('${item.id}')">Restock</button>
                <button class="btn btn-secondary" onclick="app.editInventoryItem('${item.id}')">Edit</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  async loadAnalytics() {
    try {
      const revenue = await fetch(`${API_BASE}/dashboard/revenue`).then(r => r.json());
      
      document.getElementById('revenue-today').textContent = '$' + this.formatNumber(revenue.today);
      document.getElementById('revenue-week').textContent = '$' + this.formatNumber(revenue.this_week);
      document.getElementById('revenue-month').textContent = '$' + this.formatNumber(revenue.this_month);
    } catch (error) {
      console.error('Analytics load error:', error);
    }
  }

  // Modal Functions
  showCreateWorkOrder() {
    // Simplified - in production would show modal with form
    alert('Create Work Order modal would open here');
  }

  showCreateTechnician() {
    alert('Create Technician modal would open here');
  }

  showCreateInventoryItem() {
    alert('Create Inventory Item modal would open here');
  }

  editWorkOrder(id) {
    alert(`Edit work order ${id}`);
  }

  editTechnician(id) {
    alert(`Edit technician ${id}`);
  }

  editInventoryItem(id) {
    alert(`Edit inventory item ${id}`);
  }

  async restockItem(id) {
    const quantity = prompt('Enter restock quantity:');
    if (!quantity || isNaN(quantity)) return;

    try {
      await fetch(`${API_BASE}/inventory/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item_id: id,
          transaction_type: 'restock',
          quantity: parseInt(quantity),
          notes: 'Manual restock'
        })
      });

      alert('Item restocked successfully');
      this.loadInventory();
      this.loadDashboard();
    } catch (error) {
      alert('Restock failed: ' + error.message);
    }
  }

  // Utility Functions
  getPriorityClass(priority) {
    const map = {
      high: 'danger',
      medium: 'warning',
      low: 'success'
    };
    return map[priority] || 'neutral';
  }

  getStatusClass(status) {
    const map = {
      pending: 'warning',
      in_progress: 'info',
      completed: 'success',
      cancelled: 'neutral'
    };
    return map[status] || 'neutral';
  }

  getTechStatusClass(status) {
    const map = {
      available: 'success',
      on_job: 'info',
      off_duty: 'neutral'
    };
    return map[status] || 'neutral';
  }

  formatNumber(num) {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  }
}

// Initialize app
const app = new FieldOpsApp();
window.app = app;
