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

    // Total Products
    const [productRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM product'
    );

    // Total Stock Value
    const [valueRows] = await pool.query<RowDataPacket[]>(
      `SELECT COALESCE(SUM(s.quantity_available * p.unit_price), 0) as total_value
       FROM stock s JOIN product p ON s.product_id = p.product_id`
    );

    // Active Purchase Orders
    const [poRows] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) as count FROM purchase_order WHERE status IN ('Pending', 'Approved')"
    );

    // Low Stock Alerts
    const [lowStockRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(DISTINCT s.product_id) as count
       FROM stock s
       JOIN reorder_rule r ON s.product_id = r.product_id
       WHERE s.quantity_available < r.threshold_qty`
    );

    return NextResponse.json({
      totalProducts: productRows[0].count,
      totalStockValue: valueRows[0].total_value,
      activeOrders: poRows[0].count,
      lowStockAlerts: lowStockRows[0].count,
    });
  } catch (error: any) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
