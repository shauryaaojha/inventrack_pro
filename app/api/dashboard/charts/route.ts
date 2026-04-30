import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Stock value by category
    const [categoryStock] = await pool.query<RowDataPacket[]>(
      `SELECT c.category_name, COALESCE(SUM(s.quantity_available * p.unit_price), 0) as value
       FROM category c
       LEFT JOIN product p ON c.category_id = p.category_id
       LEFT JOIN stock s ON p.product_id = s.product_id
       GROUP BY c.category_id, c.category_name
       ORDER BY value DESC`
    );

    // Transactions over last 30 days
    const [transactions] = await pool.query<RowDataPacket[]>(
      `SELECT DATE(txn_date) as date, COUNT(*) as count
       FROM stock_transaction
       WHERE txn_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       GROUP BY DATE(txn_date)
       ORDER BY date ASC`
    );

    // Recent purchase orders
    const [recentPOs] = await pool.query<RowDataPacket[]>(
      `SELECT po.po_id, s.supplier_name, po.order_date, po.status,
              COALESCE(SUM(oi.quantity_ordered * oi.unit_price), 0) as total_amount
       FROM purchase_order po
       JOIN supplier s ON po.supplier_id = s.supplier_id
       LEFT JOIN order_item oi ON po.po_id = oi.po_id
       GROUP BY po.po_id, s.supplier_name, po.order_date, po.status
       ORDER BY po.order_date DESC
       LIMIT 5`
    );

    // Low stock products
    const [lowStock] = await pool.query<RowDataPacket[]>(
      `SELECT p.product_id, p.product_name, c.category_name, 
              w.warehouse_name, s.quantity_available,
              r.threshold_qty, (r.threshold_qty - s.quantity_available) as shortage
       FROM stock s
       JOIN product p ON s.product_id = p.product_id
       JOIN category c ON p.category_id = c.category_id
       JOIN warehouse w ON s.warehouse_id = w.warehouse_id
       JOIN reorder_rule r ON p.product_id = r.product_id
       WHERE s.quantity_available < r.threshold_qty
       ORDER BY shortage DESC
       LIMIT 10`
    );

    return NextResponse.json({
      categoryStock,
      transactions,
      recentPOs,
      lowStock,
    });
  } catch (error: any) {
    console.error('Dashboard charts error:', error);
    return NextResponse.json({ error: 'Failed to fetch chart data' }, { status: 500 });
  }
}
