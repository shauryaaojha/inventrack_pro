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
      `SELECT po.po_id, s.supplier_name, po.order_date, po.expected_date, po.status,
              COALESCE(SUM(oi.quantity_ordered * oi.unit_price), 0) as total_amount
       FROM purchase_order po
       JOIN supplier s ON po.supplier_id = s.supplier_id
       LEFT JOIN order_item oi ON po.po_id = oi.po_id
       GROUP BY po.po_id, s.supplier_name, po.order_date, po.expected_date, po.status
       ORDER BY po.order_date DESC`
    );

    let csv = 'PO ID,Supplier,Order Date,Expected Date,Status,Total Amount\n';
    for (const row of rows as any[]) {
      csv += `${row.po_id},"${row.supplier_name}",${row.order_date},${row.expected_date},${row.status},${row.total_amount}\n`;
    }

    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=purchase-orders-report.csv',
      },
    });
  } catch (error: any) {
    console.error('PO export error:', error);
    return NextResponse.json({ error: 'Failed to export' }, { status: 500 });
  }
}
