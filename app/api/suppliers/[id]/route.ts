import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';
import { supplierSchema } from '@/lib/validations/supplier.schema';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const parsed = supplierSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }

    const d = parsed.data;
    await pool.query(
      `UPDATE supplier SET supplier_name=?, contact_person=?, phone=?, email=?,
       street=?, city=?, state=?, pincode=?, lead_time_days=?, status=? WHERE supplier_id=?`,
      [d.supplier_name, d.contact_person, d.phone, d.email || null, d.street, d.city, d.state, d.pincode, d.lead_time_days, d.status, id]
    );

    return NextResponse.json({ message: 'Supplier updated' });
  } catch (error: any) {
    console.error('Supplier PUT error:', error);
    return NextResponse.json({ error: 'Failed to update supplier' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    await pool.query('DELETE FROM supplier WHERE supplier_id = ?', [id]);
    return NextResponse.json({ message: 'Supplier deleted' });
  } catch (error: any) {
    console.error('Supplier DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete supplier' }, { status: 500 });
  }
}
