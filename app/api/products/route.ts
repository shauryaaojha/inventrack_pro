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

    const { 
      product_name, category_id, unit, unit_price, 
      reorder_level, max_stock_level, status,
      warehouse_id, initial_stock 
    } = parsed.data;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [pResult] = await conn.query(
        `INSERT INTO product (product_name, category_id, unit, unit_price, reorder_level, max_stock_level, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [product_name, category_id, unit, unit_price, reorder_level, max_stock_level, status]
      );

      const productId = (pResult as any).insertId;

      // If initial stock and warehouse are provided, create stock entry
      if (warehouse_id !== undefined && initial_stock !== undefined) {
        await conn.query(
          `INSERT INTO stock (product_id, warehouse_id, quantity_available, quantity_reserved, last_updated)
           VALUES (?, ?, ?, 0, NOW())`,
          [productId, warehouse_id, initial_stock]
        );

        // Also add a stock transaction record for transparency
        await conn.query(
          `INSERT INTO stock_transaction (product_id, warehouse_id, employee_id, txn_type, quantity, txn_date, remarks)
           VALUES (?, ?, ?, 'IN', ?, NOW(), 'Initial stock on product creation')`,
          [productId, warehouse_id, (session.user as any).employee_id || 1, initial_stock]
        );
      }

      // Log to audit
      await conn.query(
        `INSERT INTO audit_log (table_name, action, record_id, changed_by, details)
         VALUES ('product', 'INSERT', ?, ?, ?)`,
        [productId, session.user?.email, `Created product: ${product_name}${initial_stock ? ` with initial stock ${initial_stock}` : ''}`]
      );

      await conn.commit();
      return NextResponse.json({ message: 'Product created', id: productId }, { status: 201 });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (error: any) {
    if (error.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'Product with this name already exists' }, { status: 409 });
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return NextResponse.json({ error: 'Invalid category or warehouse ID' }, { status: 400 });
    }
    console.error('Products POST error:', error);
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 });
  }
}
