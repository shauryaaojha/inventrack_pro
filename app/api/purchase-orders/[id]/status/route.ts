import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const { status } = body;

    if (!['Approved', 'Received', 'Cancelled'].includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Update PO status
      await conn.query('UPDATE purchase_order SET status = ? WHERE po_id = ?', [status, id]);

      // If status is Received, update stock for each order item
      if (status === 'Received') {
        const [items] = await conn.query<RowDataPacket[]>(
          'SELECT oi.*, po.employee_id FROM order_item oi JOIN purchase_order po ON oi.po_id = po.po_id WHERE oi.po_id = ?',
          [id]
        );

        // Get the employee's warehouse
        const [poRows] = await conn.query<RowDataPacket[]>(
          `SELECT e.warehouse_id FROM purchase_order po
           JOIN employee e ON po.employee_id = e.employee_id
           WHERE po.po_id = ?`, [id]
        );
        const warehouseId = poRows[0]?.warehouse_id || 1;

        for (const item of items as any[]) {
          // Check if stock exists
          const [stockRows] = await conn.query<RowDataPacket[]>(
            'SELECT stock_id, quantity_available FROM stock WHERE product_id = ? AND warehouse_id = ?',
            [item.product_id, warehouseId]
          );

          if (stockRows.length > 0) {
            await conn.query(
              'UPDATE stock SET quantity_available = quantity_available + ?, last_updated = NOW() WHERE stock_id = ?',
              [item.quantity_ordered, stockRows[0].stock_id]
            );
          } else {
            await conn.query(
              'INSERT INTO stock (product_id, warehouse_id, quantity_available, quantity_reserved, last_updated) VALUES (?, ?, ?, 0, NOW())',
              [item.product_id, warehouseId, item.quantity_ordered]
            );
          }

          // Record stock transaction
          await conn.query(
            `INSERT INTO stock_transaction (product_id, warehouse_id, employee_id, txn_type, quantity, txn_date, remarks)
             VALUES (?, ?, ?, 'IN', ?, NOW(), ?)`,
            [item.product_id, warehouseId, item.employee_id, item.quantity_ordered, `PO #${id} received`]
          );
        }
      }

      // Audit log
      await conn.query(
        `INSERT INTO audit_log (table_name, action, record_id, changed_by, details)
         VALUES ('purchase_order', 'STATUS_CHANGE', ?, ?, ?)`,
        [id, session.user?.email, `Status changed to ${status}`]
      );

      await conn.commit();
      return NextResponse.json({ message: `Purchase order ${status.toLowerCase()}` });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (error: any) {
    console.error('PO status PUT error:', error);
    return NextResponse.json({ error: 'Failed to update status' }, { status: 500 });
  }
}
