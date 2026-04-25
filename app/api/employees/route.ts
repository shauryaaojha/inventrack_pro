import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { employeeSchema } from '@/lib/validations/other.schema';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT e.*, w.warehouse_name
       FROM employee e
       LEFT JOIN warehouse w ON e.warehouse_id = w.warehouse_id
       ORDER BY e.employee_id`
    );
    return NextResponse.json(rows);
  } catch (error: any) {
    console.error('Employees GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch employees' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const parsed = employeeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const d = parsed.data;
    const [result] = await pool.query(
      `INSERT INTO employee (first_name, last_name, role, email, warehouse_id)
       VALUES (?, ?, ?, ?, ?)`,
      [d.first_name, d.last_name, d.role, d.email, d.warehouse_id]
    );

    return NextResponse.json({ message: 'Employee created', id: (result as any).insertId }, { status: 201 });
  } catch (error: any) {
    console.error('Employees POST error:', error);
    return NextResponse.json({ error: 'Failed to create employee' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { employee_id, ...data } = body;
    const parsed = employeeSchema.safeParse(data);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const d = parsed.data;
    await pool.query(
      `UPDATE employee SET first_name=?, last_name=?, role=?, email=?, warehouse_id=? WHERE employee_id=?`,
      [d.first_name, d.last_name, d.role, d.email, d.warehouse_id, employee_id]
    );

    return NextResponse.json({ message: 'Employee updated' });
  } catch (error: any) {
    console.error('Employees PUT error:', error);
    return NextResponse.json({ error: 'Failed to update employee' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Employee ID required' }, { status: 400 });

    await pool.query('DELETE FROM employee WHERE employee_id = ?', [id]);
    return NextResponse.json({ message: 'Employee deleted' });
  } catch (error: any) {
    console.error('Employees DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete employee' }, { status: 500 });
  }
}
