const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

async function seed() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'shaurya2006',
    database: process.env.DB_NAME || 'inventory_db',
  });

  console.log('Seeding database...');

  try {
    // 1. Seed User
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await pool.query(
      `INSERT INTO users (email, password, name, role) 
       VALUES (?, ?, ?, ?) 
       ON DUPLICATE KEY UPDATE name=VALUES(name)`,
      ['admin@inventory.com', hashedPassword, 'Admin User', 'admin']
    );
    console.log('User seeded: admin@inventory.com / admin123');

    // 2. Seed Categories
    const categories = [
      ['Electronics', 'Gadgets and hardware'],
      ['Furniture', 'Office and home furniture'],
      ['Office Supplies', 'Paper, pens, and desk items']
    ];
    for (const [name, desc] of categories) {
      await pool.query(`INSERT IGNORE INTO category (category_name, description) VALUES (?, ?)`, [name, desc]);
    }
    console.log('Categories seeded.');

    // 3. Seed Warehouses
    const warehouses = [
      ['Main Warehouse', 'New Delhi', 'Delhi', 1, 5000, 0],
      ['Secondary Hub', 'Mumbai', 'Maharashtra', null, 2000, 0]
    ];
    for (const [name, city, state, mgr, cap, used] of warehouses) {
      await pool.query(
        `INSERT IGNORE INTO warehouse (warehouse_name, city, state, manager_id, total_capacity, used_capacity) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [name, city, state, mgr, cap, used]
      );
    }
    console.log('Warehouses seeded.');

    // 4. Seed Suppliers
    const suppliers = [
      ['Tech Corp', 'John Doe', '1234567890', 'john@techcorp.com', '123 Street', 'Bangalore', 'Karnataka', '560001', 7, 'Active'],
      ['Furniture World', 'Jane Smith', '0987654321', 'jane@fw.com', '456 Avenue', 'Pune', 'Maharashtra', '411001', 14, 'Active']
    ];
    for (const s of suppliers) {
      await pool.query(
        `INSERT IGNORE INTO supplier (supplier_name, contact_person, phone, email, street, city, state, pincode, lead_time_days, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        s
      );
    }
    console.log('Suppliers seeded.');

    console.log('Database seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await pool.end();
  }
}

seed();
