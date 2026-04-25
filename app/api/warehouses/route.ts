import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { warehouseSchema } from '@/lib/validations/other.schema';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT w.*, CONCAT(e.first_name, ' ', e.last_name) as manager_name
       FROM warehouse w
       LEFT JOIN employee e ON w.manager_id = e.employee_id
       ORDER BY w.warehouse_id`
    );
    return NextResponse.json(rows);
  } catch (error: any) {
    console.error('Warehouses GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch warehouses' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const parsed = warehouseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const d = parsed.data;
    const [result] = await pool.query(
      `INSERT INTO warehouse (warehouse_name, city, state, manager_id, total_capacity, used_capacity)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [d.warehouse_name, d.city, d.state, d.manager_id, d.total_capacity, d.used_capacity]
    );

    return NextResponse.json({ message: 'Warehouse created', id: (result as any).insertId }, { status: 201 });
  } catch (error: any) {
    console.error('Warehouses POST error:', error);
    return NextResponse.json({ error: 'Failed to create warehouse' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { warehouse_id, ...data } = body;
    const parsed = warehouseSchema.safeParse(data);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const d = parsed.data;
    await pool.query(
      `UPDATE warehouse SET warehouse_name=?, city=?, state=?, manager_id=?,
       total_capacity=?, used_capacity=? WHERE warehouse_id=?`,
      [d.warehouse_name, d.city, d.state, d.manager_id, d.total_capacity, d.used_capacity, warehouse_id]
    );

    return NextResponse.json({ message: 'Warehouse updated' });
  } catch (error: any) {
    console.error('Warehouses PUT error:', error);
    return NextResponse.json({ error: 'Failed to update warehouse' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Warehouse ID required' }, { status: 400 });

    await pool.query('DELETE FROM warehouse WHERE warehouse_id = ?', [id]);
    return NextResponse.json({ message: 'Warehouse deleted' });
  } catch (error: any) {
    console.error('Warehouses DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete warehouse' }, { status: 500 });
  }
}
