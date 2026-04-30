import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';

// Load .env.local
dotenv.config({ path: path.join(process.cwd(), 'inventory-app', '.env.local') });

async function test() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'shaurya2006',
    database: process.env.DB_NAME || 'inventory_db',
  });

  try {
    console.log('Connecting to database...');
    const [rows] = await pool.query('SELECT 1 + 1 AS result');
    console.log('Connection successful, result:', (rows as any)[0].result);

    console.log('Attempting an INSERT...');
    const [result] = await pool.query('INSERT INTO audit_log (table_name, action, details) VALUES (?, ?, ?)', 
      ['test_table', 'TEST', 'Test from scratch script']);
    console.log('Insert successful, ID:', (result as any).insertId);

    console.log('Checking if it exists...');
    const [check] = await pool.query('SELECT * FROM audit_log WHERE log_id = ?', [(result as any).insertId]);
    console.log('Found:', (check as any).length > 0 ? 'YES' : 'NO');

    await pool.end();
  } catch (err) {
    console.error('Error:', err);
  }
}

test();
