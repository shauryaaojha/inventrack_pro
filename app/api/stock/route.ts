import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const warehouseId = searchParams.get('warehouse');

    let query = `
      SELECT s.*, p.product_name, p.unit_price, p.reorder_level,
             c.category_name, w.warehouse_name,
             r.threshold_qty
      FROM stock s
      JOIN product p ON s.product_id = p.product_id
      JOIN category c ON p.category_id = c.category_id
      JOIN warehouse w ON s.warehouse_id = w.warehouse_id
      LEFT JOIN reorder_rule r ON s.product_id = r.product_id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (warehouseId) {
      query += ' AND s.warehouse_id = ?';
      params.push(warehouseId);
    }

    query += ' ORDER BY s.product_id';

    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    return NextResponse.json(rows);
  } catch (error: any) {
    console.error('Stock GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch stock' }, { status: 500 });
  }
}
