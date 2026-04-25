import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { product_id } = body;

    if (!product_id) {
      return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
    }

    // Get current stock across all warehouses
    const [stockRows] = await pool.query<RowDataPacket[]>(
      'SELECT COALESCE(SUM(quantity_available), 0) as total_stock FROM stock WHERE product_id = ?',
      [product_id]
    );

    // Get reorder rule
    const [ruleRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM reorder_rule WHERE product_id = ?',
      [product_id]
    );

    if (ruleRows.length === 0) {
      return NextResponse.json({ created: false, reason: 'No reorder rule found for this product' });
    }

    const rule = ruleRows[0];
    const totalStock = stockRows[0].total_stock;

    if (totalStock >= rule.threshold_qty) {
      return NextResponse.json({ created: false, reason: 'Stock is above threshold' });
    }

    if (rule.auto_reorder !== 'YES') {
      return NextResponse.json({ created: false, reason: 'Auto-reorder is disabled for this product' });
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Get supply price from product_supplier
      const [supplyRows] = await conn.query<RowDataPacket[]>(
        'SELECT supply_price FROM product_supplier WHERE product_id = ? AND supplier_id = ?',
        [product_id, rule.preferred_supplier_id]
      );

      const supplyPrice = supplyRows.length > 0 ? supplyRows[0].supply_price : 0;

      // Create purchase order
      const [poResult] = await conn.query(
        `INSERT INTO purchase_order (supplier_id, employee_id, order_date, expected_date, status)
         VALUES (?, 1, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 7 DAY), 'Pending')`,
        [rule.preferred_supplier_id]
      );

      const poId = (poResult as any).insertId;

      // Insert order item
      await conn.query(
        'INSERT INTO order_item (po_id, product_id, quantity_ordered, unit_price) VALUES (?, ?, ?, ?)',
        [poId, product_id, rule.reorder_qty, supplyPrice]
      );

      // Audit log
      await conn.query(
        `INSERT INTO audit_log (table_name, action, record_id, changed_by, details)
         VALUES ('purchase_order', 'AUTO_REORDER_TRIGGERED', ?, ?, ?)`,
        [poId, session.user?.email, `Auto-reorder triggered for product #${product_id}, PO #${poId} created`]
      );

      await conn.commit();
      return NextResponse.json({ created: true, po_id: poId });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (error: any) {
    console.error('Reorder trigger error:', error);
    return NextResponse.json({ error: 'Failed to trigger reorder' }, { status: 500 });
  }
}
