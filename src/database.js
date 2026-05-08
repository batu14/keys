const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');

let db = null;

function initDatabase() {
  const userDataPath = app.getPath('userData');
  if (!fs.existsSync(userDataPath)) {
    fs.mkdirSync(userDataPath, { recursive: true });
  }

  const dbPath = path.join(userDataPath, 'server-keys.db');
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      company TEXT,
      email TEXT,
      phone TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS servers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      type TEXT,
      ip_address TEXT,
      port INTEGER,
      username TEXT,
      password TEXT,
      ssh_key TEXT,
      os TEXT,
      location TEXT,
      provider TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_servers_customer ON servers(customer_id);
    CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);
  `);

  return db;
}

function getDb() {
  if (!db) {
    throw new Error('Database not initialized');
  }
  return db;
}

const customerOps = {
  getAll: () => {
    const stmt = getDb().prepare(`
      SELECT c.*,
        (SELECT COUNT(*) FROM servers s WHERE s.customer_id = c.id) AS server_count
      FROM customers c
      ORDER BY c.name COLLATE NOCASE ASC
    `);
    return stmt.all();
  },

  getById: (id) => {
    const stmt = getDb().prepare('SELECT * FROM customers WHERE id = ?');
    return stmt.get(id);
  },

  search: (query) => {
    const stmt = getDb().prepare(`
      SELECT c.*,
        (SELECT COUNT(*) FROM servers s WHERE s.customer_id = c.id) AS server_count
      FROM customers c
      WHERE c.name LIKE ? OR c.company LIKE ? OR c.email LIKE ?
      ORDER BY c.name COLLATE NOCASE ASC
    `);
    const pattern = `%${query}%`;
    return stmt.all(pattern, pattern, pattern);
  },

  create: (data) => {
    const stmt = getDb().prepare(`
      INSERT INTO customers (name, company, email, phone, notes)
      VALUES (@name, @company, @email, @phone, @notes)
    `);
    const result = stmt.run({
      name: data.name,
      company: data.company || null,
      email: data.email || null,
      phone: data.phone || null,
      notes: data.notes || null
    });
    return customerOps.getById(result.lastInsertRowid);
  },

  update: (id, data) => {
    const stmt = getDb().prepare(`
      UPDATE customers
      SET name = @name,
          company = @company,
          email = @email,
          phone = @phone,
          notes = @notes,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = @id
    `);
    stmt.run({
      id,
      name: data.name,
      company: data.company || null,
      email: data.email || null,
      phone: data.phone || null,
      notes: data.notes || null
    });
    return customerOps.getById(id);
  },

  delete: (id) => {
    const stmt = getDb().prepare('DELETE FROM customers WHERE id = ?');
    return stmt.run(id);
  }
};

const serverOps = {
  getByCustomer: (customerId) => {
    const stmt = getDb().prepare(`
      SELECT * FROM servers
      WHERE customer_id = ?
      ORDER BY name COLLATE NOCASE ASC
    `);
    return stmt.all(customerId);
  },

  getById: (id) => {
    const stmt = getDb().prepare('SELECT * FROM servers WHERE id = ?');
    return stmt.get(id);
  },

  create: (data) => {
    const stmt = getDb().prepare(`
      INSERT INTO servers (
        customer_id, name, type, ip_address, port, username,
        password, ssh_key, os, location, provider, notes
      ) VALUES (
        @customer_id, @name, @type, @ip_address, @port, @username,
        @password, @ssh_key, @os, @location, @provider, @notes
      )
    `);
    const result = stmt.run({
      customer_id: data.customer_id,
      name: data.name,
      type: data.type || null,
      ip_address: data.ip_address || null,
      port: data.port || null,
      username: data.username || null,
      password: data.password || null,
      ssh_key: data.ssh_key || null,
      os: data.os || null,
      location: data.location || null,
      provider: data.provider || null,
      notes: data.notes || null
    });
    return serverOps.getById(result.lastInsertRowid);
  },

  update: (id, data) => {
    const stmt = getDb().prepare(`
      UPDATE servers
      SET name = @name,
          type = @type,
          ip_address = @ip_address,
          port = @port,
          username = @username,
          password = @password,
          ssh_key = @ssh_key,
          os = @os,
          location = @location,
          provider = @provider,
          notes = @notes,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = @id
    `);
    stmt.run({
      id,
      name: data.name,
      type: data.type || null,
      ip_address: data.ip_address || null,
      port: data.port || null,
      username: data.username || null,
      password: data.password || null,
      ssh_key: data.ssh_key || null,
      os: data.os || null,
      location: data.location || null,
      provider: data.provider || null,
      notes: data.notes || null
    });
    return serverOps.getById(id);
  },

  delete: (id) => {
    const stmt = getDb().prepare('DELETE FROM servers WHERE id = ?');
    return stmt.run(id);
  }
};

module.exports = {
  initDatabase,
  customerOps,
  serverOps
};
