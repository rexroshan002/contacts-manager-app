const mysql = require('mysql2');
require('dotenv').config();

// In-memory data store for fallback/development
let inMemoryContacts = [
  { id: 1, name: 'Alex Rivera', email: 'alex.rivera@example.com', phone: '555-019-2834' },
  { id: 2, name: 'Sarah Chen', email: 'sarah.chen@example.com', phone: '555-014-9821' },
  { id: 3, name: 'Marcus Vance', email: 'marcus.vance@example.com', phone: '555-017-4432' }
];
let nextId = 4;

function executeInMemoryQuery(sql, params = []) {
  const normalizedSql = sql.trim().toLowerCase();

  // 1. SELECT * FROM contacts
  if (normalizedSql.startsWith('select')) {
    return [inMemoryContacts.map(c => ({ ...c })), []];
  }

  // 2. INSERT INTO contacts (name, email, phone) VALUES (?, ?, ?)
  if (normalizedSql.startsWith('insert')) {
    const [name, email, phone] = params;
    const emailExists = inMemoryContacts.some(
      c => c.email && c.email.toLowerCase() === (email || '').toLowerCase()
    );
    if (emailExists) {
      const err = new Error('Duplicate entry for email');
      err.code = 'ER_DUP_ENTRY';
      throw err;
    }

    const newContact = {
      id: nextId++,
      name: name || '',
      email: email || '',
      phone: phone || ''
    };
    inMemoryContacts.push(newContact);
    return [{ insertId: newContact.id, affectedRows: 1 }, []];
  }

  // 3. UPDATE contacts SET name=?, email=?, phone=? WHERE id=?
  if (normalizedSql.startsWith('update')) {
    const [name, email, phone, id] = params;
    const targetId = Number(id);
    const index = inMemoryContacts.findIndex(c => c.id === targetId);

    if (index === -1) {
      return [{ affectedRows: 0 }, []];
    }

    const emailExists = inMemoryContacts.some(
      c => c.id !== targetId && c.email && c.email.toLowerCase() === (email || '').toLowerCase()
    );
    if (emailExists) {
      const err = new Error('Duplicate entry for email');
      err.code = 'ER_DUP_ENTRY';
      throw err;
    }

    inMemoryContacts[index] = {
      id: targetId,
      name: name || inMemoryContacts[index].name,
      email: email || inMemoryContacts[index].email,
      phone: phone || inMemoryContacts[index].phone
    };
    return [{ affectedRows: 1 }, []];
  }

  // 4. DELETE FROM contacts WHERE id=?
  if (normalizedSql.startsWith('delete')) {
    const [id] = params;
    const targetId = Number(id);
    const initialLen = inMemoryContacts.length;
    inMemoryContacts = inMemoryContacts.filter(c => c.id !== targetId);
    const affected = inMemoryContacts.length < initialLen ? 1 : 0;
    return [{ affectedRows: affected }, []];
  }

  return [[], []];
}

let pool = null;
if (process.env.DB_HOST && process.env.DB_USER) {
  try {
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    }).promise();
  } catch (err) {
    console.warn('[DB] MySQL pool initialization failed. Falling back to in-memory store:', err.message);
    pool = null;
  }
}

const db = {
  async query(sql, params = []) {
    if (pool) {
      try {
        return await pool.query(sql, params);
      } catch (err) {
        // If connection fails (e.g. offline MySQL server), use fallback
        if (
          err.code === 'ECONNREFUSED' ||
          err.code === 'ETIMEDOUT' ||
          err.code === 'ENOTFOUND' ||
          err.code === 'ER_ACCESS_DENIED_ERROR'
        ) {
          console.warn(`[DB] MySQL server unreachable (${err.code}). Using in-memory store.`);
          return executeInMemoryQuery(sql, params);
        }
        throw err;
      }
    }
    return executeInMemoryQuery(sql, params);
  }
};

module.exports = db;