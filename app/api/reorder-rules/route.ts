import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { reorderRuleSchema } from '@/lib/validations/other.schema';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT r.*, p.product_name, s.supplier_name,
              COALESCE((SELECT SUM(st.quantity_available) FROM stock st WHERE st.product_id = r.product_id), 0) as current_stock
       FROM reorder_rule r
       JOIN product p ON r.product_id = p.product_id
       LEFT JOIN supplier s ON r.preferred_supplier_id = s.supplier_id
       ORDER BY r.rule_id`
    );
    return NextResponse.json(rows);
  } catch (error: any) {
    console.error('Reorder rules GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch reorder rules' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const parsed = reorderRuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const d = parsed.data;
    // Upsert: INSERT ... ON DUPLICATE KEY UPDATE
    await pool.query(
      `INSERT INTO reorder_rule (product_id, threshold_qty, reorder_qty, auto_reorder, preferred_supplier_id)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE threshold_qty=VALUES(threshold_qty), reorder_qty=VALUES(reorder_qty),
       auto_reorder=VALUES(auto_reorder), preferred_supplier_id=VALUES(preferred_supplier_id)`,
      [d.product_id, d.threshold_qty, d.reorder_qty, d.auto_reorder, d.preferred_supplier_id]
    );

    return NextResponse.json({ message: 'Reorder rule saved' }, { status: 201 });
  } catch (error: any) {
    console.error('Reorder rules POST error:', error);
    return NextResponse.json({ error: 'Failed to save reorder rule' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { rule_id, ...data } = body;
    const parsed = reorderRuleSchema.safeParse(data);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const d = parsed.data;
    await pool.query(
      `UPDATE reorder_rule SET product_id=?, threshold_qty=?, reorder_qty=?,
       auto_reorder=?, preferred_supplier_id=? WHERE rule_id=?`,
      [d.product_id, d.threshold_qty, d.reorder_qty, d.auto_reorder, d.preferred_supplier_id, rule_id]
    );

    return NextResponse.json({ message: 'Reorder rule updated' });
  } catch (error: any) {
    console.error('Reorder rules PUT error:', error);
    return NextResponse.json({ error: 'Failed to update reorder rule' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Rule ID required' }, { status: 400 });

    await pool.query('DELETE FROM reorder_rule WHERE rule_id = ?', [id]);
    return NextResponse.json({ message: 'Reorder rule deleted' });
  } catch (error: any) {
    console.error('Reorder rules DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete reorder rule' }, { status: 500 });
  }
}
