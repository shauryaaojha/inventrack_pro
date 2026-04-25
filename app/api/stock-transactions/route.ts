import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { stockTransactionSchema } from '@/lib/validations/stockTransaction.schema';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const warehouse = searchParams.get('warehouse') || '';
    const txnType = searchParams.get('type') || '';
    const search = searchParams.get('search') || '';
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';

    let query = `
      SELECT st.*, p.product_name, w.warehouse_name,
             CONCAT(e.first_name, ' ', e.last_name) as employee_name
      FROM stock_transaction st
      JOIN product p ON st.product_id = p.product_id
      JOIN warehouse w ON st.warehouse_id = w.warehouse_id
      LEFT JOIN employee e ON st.employee_id = e.employee_id
      WHERE 1=1
    `;
    let countQuery = `SELECT COUNT(*) as total FROM stock_transaction st
      JOIN product p ON st.product_id = p.product_id WHERE 1=1`;
    const params: any[] = [];
    const countParams: any[] = [];

    if (warehouse) {
      query += ' AND st.warehouse_id = ?';
      countQuery += ' AND st.warehouse_id = ?';
      params.push(warehouse);
      countParams.push(warehouse);
    }
    if (txnType) {
      query += ' AND st.txn_type = ?';
      countQuery += ' AND st.txn_type = ?';
      params.push(txnType);
      countParams.push(txnType);
    }
    if (search) {
      query += ' AND p.product_name LIKE ?';
      countQuery += ' AND p.product_name LIKE ?';
      params.push(`%${search}%`);
      countParams.push(`%${search}%`);
    }
    if (startDate) {
      query += ' AND st.txn_date >= ?';
      countQuery += ' AND st.txn_date >= ?';
      params.push(startDate);
      countParams.push(startDate);
    }
    if (endDate) {
      query += ' AND st.txn_date <= ?';
      countQuery += ' AND st.txn_date <= ?';
      params.push(endDate);
      countParams.push(endDate);
    }

    query += ' ORDER BY st.txn_date DESC LIMIT ? OFFSET ?';
    params.push(pageSize, (page - 1) * pageSize);

    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    const [countRows] = await pool.query<RowDataPacket[]>(countQuery, countParams);

    return NextResponse.json({
      data: rows,
      total: countRows[0].total,
      page,
      pageSize,
    });
  } catch (error: any) {
    console.error('Stock transactions GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const parsed = stockTransactionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const { product_id, warehouse_id, txn_type, quantity, remarks } = parsed.data;
    const employee_id = (session.user as any).employee_id || 1;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Insert stock transaction
      await conn.query(
        `INSERT INTO stock_transaction (product_id, warehouse_id, employee_id, txn_type, quantity, txn_date, remarks)
         VALUES (?, ?, ?, ?, ?, NOW(), ?)`,
        [product_id, warehouse_id, employee_id, txn_type, quantity, remarks]
      );

      // Update stock
      const [stockRows] = await conn.query<RowDataPacket[]>(
        'SELECT stock_id, quantity_available FROM stock WHERE product_id = ? AND warehouse_id = ?',
        [product_id, warehouse_id]
      );

      if (stockRows.length > 0) {
        let newQty = stockRows[0].quantity_available;
        switch (txn_type) {
          case 'IN':
          case 'RETURN':
            newQty += quantity;
            break;
          case 'OUT':
            newQty -= quantity;
            break;
          case 'ADJUST':
            newQty = quantity;
            break;
        }

        await conn.query(
          'UPDATE stock SET quantity_available = ?, last_updated = NOW() WHERE stock_id = ?',
          [Math.max(0, newQty), stockRows[0].stock_id]
        );
      } else {
        await conn.query(
          'INSERT INTO stock (product_id, warehouse_id, quantity_available, quantity_reserved, last_updated) VALUES (?, ?, ?, 0, NOW())',
          [product_id, warehouse_id, txn_type === 'OUT' ? 0 : quantity]
        );
      }

      // Audit log
      await conn.query(
        `INSERT INTO audit_log (table_name, action, record_id, changed_by, details)
         VALUES ('stock_transaction', 'INSERT', ?, ?, ?)`,
        [product_id, session.user?.email, `${txn_type} ${quantity} units`]
      );

      await conn.commit();
      return NextResponse.json({ message: 'Transaction recorded' }, { status: 201 });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (error: any) {
    console.error('Stock transaction POST error:', error);
    return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 });
  }
}
