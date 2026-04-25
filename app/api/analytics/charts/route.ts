import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // PO totals by supplier (last 3 months)
    const [poBySupplier] = await pool.query<RowDataPacket[]>(
      `SELECT s.supplier_name, COALESCE(SUM(oi.quantity_ordered * oi.unit_price), 0) as total
       FROM purchase_order po
       JOIN supplier s ON po.supplier_id = s.supplier_id
       LEFT JOIN order_item oi ON po.po_id = oi.po_id
       WHERE po.order_date >= DATE_SUB(CURDATE(), INTERVAL 3 MONTH)
       GROUP BY s.supplier_id, s.supplier_name
       ORDER BY total DESC`
    );

    // Stock distribution by category (% of total value)
    const [stockByCategory] = await pool.query<RowDataPacket[]>(
      `SELECT c.category_name, COALESCE(SUM(st.quantity_available * p.unit_price), 0) as value
       FROM category c
       LEFT JOIN product p ON c.category_id = p.category_id
       LEFT JOIN stock st ON p.product_id = st.product_id
       GROUP BY c.category_id, c.category_name
       HAVING value > 0
       ORDER BY value DESC`
    );

    // Transaction volume (IN vs OUT) last 30 days
    const [txnVolume] = await pool.query<RowDataPacket[]>(
      `SELECT DATE(txn_date) as date,
              SUM(CASE WHEN txn_type = 'IN' THEN quantity ELSE 0 END) as in_qty,
              SUM(CASE WHEN txn_type = 'OUT' THEN quantity ELSE 0 END) as out_qty
       FROM stock_transaction
       WHERE txn_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       GROUP BY DATE(txn_date)
       ORDER BY date ASC`
    );

    // Top 5 products by stock value
    const [topProducts] = await pool.query<RowDataPacket[]>(
      `SELECT p.product_name, COALESCE(SUM(st.quantity_available * p.unit_price), 0) as value
       FROM product p
       LEFT JOIN stock st ON p.product_id = st.product_id
       GROUP BY p.product_id, p.product_name
       ORDER BY value DESC
       LIMIT 5`
    );

    // Aggregate stats
    const [totalValue] = await pool.query<RowDataPacket[]>(
      'SELECT COALESCE(SUM(s.quantity_available * p.unit_price), 0) as total FROM stock s JOIN product p ON s.product_id = p.product_id'
    );
    const [avgLeadTime] = await pool.query<RowDataPacket[]>(
      'SELECT COALESCE(AVG(lead_time_days), 0) as avg_lead_time FROM supplier WHERE status = "Active"'
    );
    const [priceVariance] = await pool.query<RowDataPacket[]>(
      'SELECT COALESCE(VARIANCE(unit_price), 0) as variance FROM product'
    );
    const [mostStocked] = await pool.query<RowDataPacket[]>(
      `SELECT p.product_name, COALESCE(SUM(s.quantity_available), 0) as total_qty
       FROM product p JOIN stock s ON p.product_id = s.product_id
       GROUP BY p.product_id, p.product_name
       ORDER BY total_qty DESC LIMIT 1`
    );

    // Set operations
    const [neverOrdered] = await pool.query<RowDataPacket[]>(
      `SELECT p.product_name FROM product p
       WHERE p.product_id NOT IN (SELECT DISTINCT product_id FROM order_item)
       ORDER BY p.product_name`
    );

    const [noAutoReorder] = await pool.query<RowDataPacket[]>(
      `SELECT p.product_name FROM product p
       LEFT JOIN reorder_rule r ON p.product_id = r.product_id
       WHERE r.auto_reorder = 'NO' OR r.rule_id IS NULL
       ORDER BY p.product_name`
    );

    return NextResponse.json({
      poBySupplier,
      stockByCategory,
      txnVolume,
      topProducts,
      aggregates: {
        totalStockValue: totalValue[0]?.total || 0,
        avgSupplierLeadTime: Math.round(avgLeadTime[0]?.avg_lead_time || 0),
        priceVariance: Math.round(priceVariance[0]?.variance || 0),
        mostStockedProduct: mostStocked[0]?.product_name || 'N/A',
      },
      setOperations: {
        neverOrdered,
        noAutoReorder,
      },
    });
  } catch (error: any) {
    console.error('Analytics charts error:', error);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
