import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.product_name, c.category_name, w.warehouse_name,
              s.quantity_available, r.threshold_qty,
              (r.threshold_qty - s.quantity_available) as shortage
       FROM stock s
       JOIN product p ON s.product_id = p.product_id
       JOIN category c ON p.category_id = c.category_id
       JOIN warehouse w ON s.warehouse_id = w.warehouse_id
       JOIN reorder_rule r ON p.product_id = r.product_id
       WHERE s.quantity_available < r.threshold_qty
       ORDER BY shortage DESC`
    );

    // Build CSV
    let csv = 'Product Name,Category,Warehouse,Current Stock,Threshold,Shortage\n';
    for (const row of rows as any[]) {
      csv += `"${row.product_name}","${row.category_name}","${row.warehouse_name}",${row.quantity_available},${row.threshold_qty},${row.shortage}\n`;
    }

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=low-stock-report.csv',
      },
    });
  } catch (error: any) {
    console.error('Low stock export error:', error);
    return NextResponse.json({ error: 'Failed to export' }, { status: 500 });
  }
}
