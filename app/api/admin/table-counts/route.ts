import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const tables = [
      'category', 'supplier', 'warehouse', 'employee', 'product',
      'product_supplier', 'stock', 'reorder_rule', 'purchase_order',
      'order_item', 'stock_transaction', 'audit_log'
    ];

    const counts: Record<string, number> = {};

    for (const table of tables) {
      try {
        const [rows] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) as count FROM \`${table}\``);
        counts[table] = rows[0].count;
      } catch {
        counts[table] = 0;
      }
    }

    return NextResponse.json(counts);
  } catch (error: any) {
    console.error('Table counts error:', error);
    return NextResponse.json({ error: 'Failed to fetch table counts' }, { status: 500 });
  }
}
