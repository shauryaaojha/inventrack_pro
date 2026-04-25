import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { productSchema } from '@/lib/validations/product.schema';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.*, c.category_name FROM product p
       JOIN category c ON p.category_id = c.category_id
       WHERE p.product_id = ?`, [id]
    );

    if ((rows as any[]).length === 0) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Get suppliers for this product
    const [suppliers] = await pool.query<RowDataPacket[]>(
      `SELECT ps.*, s.supplier_name FROM product_supplier ps
       JOIN supplier s ON ps.supplier_id = s.supplier_id
       WHERE ps.product_id = ?`, [id]
    );

    return NextResponse.json({ ...rows[0], suppliers });
  } catch (error: any) {
    console.error('Product GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch product' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const { product_name, category_id, unit, unit_price, reorder_level, max_stock_level, status } = parsed.data;

    await pool.query(
      `UPDATE product SET product_name=?, category_id=?, unit=?, unit_price=?,
       reorder_level=?, max_stock_level=?, status=? WHERE product_id=?`,
      [product_name, category_id, unit, unit_price, reorder_level, max_stock_level, status, id]
    );

    await pool.query(
      `INSERT INTO audit_log (table_name, action, record_id, changed_by, details)
       VALUES ('product', 'UPDATE', ?, ?, ?)`,
      [id, session.user?.email, `Updated product: ${product_name}`]
    );

    return NextResponse.json({ message: 'Product updated' });
  } catch (error: any) {
    console.error('Product PUT error:', error);
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    await pool.query('DELETE FROM product WHERE product_id = ?', [id]);

    await pool.query(
      `INSERT INTO audit_log (table_name, action, record_id, changed_by, details)
       VALUES ('product', 'DELETE', ?, ?, ?)`,
      [id, session.user?.email, `Deleted product #${id}`]
    );

    return NextResponse.json({ message: 'Product deleted' });
  } catch (error: any) {
    console.error('Product DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 });
  }
}
