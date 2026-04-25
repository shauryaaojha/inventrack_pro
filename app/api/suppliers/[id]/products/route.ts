import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ps.*, p.product_name, p.unit
       FROM product_supplier ps
       JOIN product p ON ps.product_id = p.product_id
       WHERE ps.supplier_id = ?`, [id]
    );
    return NextResponse.json(rows);
  } catch (error: any) {
    console.error('Supplier products error:', error);
    return NextResponse.json({ error: 'Failed to fetch supplier products' }, { status: 500 });
  }
}
