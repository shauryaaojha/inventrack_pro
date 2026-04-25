import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { purchaseOrderSchema } from '@/lib/validations/purchaseOrder.schema';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || '';

    let query = `
      SELECT po.*, s.supplier_name,
             CONCAT(e.first_name, ' ', e.last_name) as employee_name,
             COALESCE(SUM(oi.quantity_ordered * oi.unit_price), 0) as total_amount
      FROM purchase_order po
      JOIN supplier s ON po.supplier_id = s.supplier_id
      LEFT JOIN employee e ON po.employee_id = e.employee_id
      LEFT JOIN order_item oi ON po.po_id = oi.po_id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (status) {
      query += ' AND po.status = ?';
      params.push(status);
    }

    query += ' GROUP BY po.po_id ORDER BY po.order_date DESC';

    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    return NextResponse.json(rows);
  } catch (error: any) {
    console.error('Purchase orders GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch purchase orders' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const parsed = purchaseOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const { supplier_id, employee_id, order_date, expected_date, items } = parsed.data;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [poResult] = await conn.query(
        `INSERT INTO purchase_order (supplier_id, employee_id, order_date, expected_date, status)
         VALUES (?, ?, ?, ?, 'Pending')`,
        [supplier_id, employee_id, order_date, expected_date]
      );

      const poId = (poResult as any).insertId;

      for (const item of items) {
        await conn.query(
          `INSERT INTO order_item (po_id, product_id, quantity_ordered, unit_price)
           VALUES (?, ?, ?, ?)`,
          [poId, item.product_id, item.quantity_ordered, item.unit_price]
        );
      }

      await conn.query(
        `INSERT INTO audit_log (table_name, action, record_id, changed_by, details)
         VALUES ('purchase_order', 'INSERT', ?, ?, ?)`,
        [poId, session.user?.email, `Created PO #${poId}`]
      );

      await conn.commit();
      return NextResponse.json({ message: 'Purchase order created', id: poId }, { status: 201 });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (error: any) {
    console.error('Purchase order POST error:', error);
    return NextResponse.json({ error: 'Failed to create purchase order' }, { status: 500 });
  }
}
