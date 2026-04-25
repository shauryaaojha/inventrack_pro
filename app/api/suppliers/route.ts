import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { supplierSchema } from '@/lib/validations/supplier.schema';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';

    let query = 'SELECT * FROM supplier WHERE 1=1';
    const params: any[] = [];

    if (search) {
      query += ' AND (supplier_name LIKE ? OR city LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    query += ' ORDER BY supplier_id DESC';
    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    return NextResponse.json(rows);
  } catch (error: any) {
    console.error('Suppliers GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch suppliers' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const parsed = supplierSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const d = parsed.data;
    const [result] = await pool.query(
      `INSERT INTO supplier (supplier_name, contact_person, phone, email, street, city, state, pincode, lead_time_days, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [d.supplier_name, d.contact_person, d.phone, d.email || null, d.street, d.city, d.state, d.pincode, d.lead_time_days, d.status]
    );

    return NextResponse.json({ message: 'Supplier created', id: (result as any).insertId }, { status: 201 });
  } catch (error: any) {
    console.error('Suppliers POST error:', error);
    return NextResponse.json({ error: 'Failed to create supplier' }, { status: 500 });
  }
}
