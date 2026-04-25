import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { productSchema } from '@/lib/validations/product.schema';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const status = searchParams.get('status') || '';

    let query = `
      SELECT p.*, c.category_name
      FROM product p
      JOIN category c ON p.category_id = c.category_id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (search) {
      query += ' AND p.product_name LIKE ?';
      params.push(`%${search}%`);
    }
    if (category) {
      query += ' AND p.category_id = ?';
      params.push(category);
    }
    if (status) {
      query += ' AND p.status = ?';
      params.push(status);
    }

    query += ' ORDER BY p.product_id DESC';

    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    return NextResponse.json(rows);
  } catch (error: any) {
    console.error('Products GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const { product_name, category_id, unit, unit_price, reorder_level, max_stock_level, status } = parsed.data;

    const [result] = await pool.query(
      `INSERT INTO product (product_name, category_id, unit, unit_price, reorder_level, max_stock_level, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [product_name, category_id, unit, unit_price, reorder_level, max_stock_level, status]
    );

    // Log to audit
    await pool.query(
      `INSERT INTO audit_log (table_name, action, record_id, changed_by, details)
       VALUES ('product', 'INSERT', ?, ?, ?)`,
      [(result as any).insertId, session.user?.email, `Created product: ${product_name}`]
    );

    return NextResponse.json({ message: 'Product created', id: (result as any).insertId }, { status: 201 });
  } catch (error: any) {
    if (error.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'Product with this name already exists' }, { status: 409 });
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return NextResponse.json({ error: 'Invalid category ID' }, { status: 400 });
    }
    console.error('Products POST error:', error);
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}
