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

    const [poRows] = await pool.query<RowDataPacket[]>(
      `SELECT po.*, s.supplier_name, s.contact_person, s.phone as supplier_phone, s.email as supplier_email,
              CONCAT(e.first_name, ' ', e.last_name) as employee_name
       FROM purchase_order po
       JOIN supplier s ON po.supplier_id = s.supplier_id
       LEFT JOIN employee e ON po.employee_id = e.employee_id
       WHERE po.po_id = ?`, [id]
    );

    if ((poRows as any[]).length === 0) {
      return NextResponse.json({ error: 'Purchase order not found' }, { status: 404 });
    }

    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT oi.*, p.product_name, p.unit
       FROM order_item oi
       JOIN product p ON oi.product_id = p.product_id
       WHERE oi.po_id = ?`, [id]
    );

    const [auditRows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM audit_log
       WHERE table_name = 'purchase_order' AND record_id = ?
       ORDER BY changed_on DESC`, [id]
    );

    return NextResponse.json({
      ...poRows[0],
      items,
      audit: auditRows,
    });
  } catch (error: any) {
    console.error('PO detail GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch purchase order' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await req.json();

    await pool.query(
      'UPDATE purchase_order SET supplier_id=?, expected_date=? WHERE po_id=?',
      [body.supplier_id, body.expected_date, id]
    );

    return NextResponse.json({ message: 'Purchase order updated' });
  } catch (error: any) {
    console.error('PO PUT error:', error);
    return NextResponse.json({ error: 'Failed to update purchase order' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    await pool.query("UPDATE purchase_order SET status = 'Cancelled' WHERE po_id = ?", [id]);

    await pool.query(
      `INSERT INTO audit_log (table_name, action, record_id, changed_by, details)
       VALUES ('purchase_order', 'STATUS_CHANGE', ?, ?, ?)`,
      [id, session.user?.email, 'Cancelled PO']
    );

    return NextResponse.json({ message: 'Purchase order cancelled' });
  } catch (error: any) {
    console.error('PO DELETE error:', error);
    return NextResponse.json({ error: 'Failed to cancel purchase order' }, { status: 500 });
  }
}
