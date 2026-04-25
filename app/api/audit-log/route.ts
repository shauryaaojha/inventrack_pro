import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import { RowDataPacket } from 'mysql2';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const tableName = searchParams.get('table') || '';
    const action = searchParams.get('action') || '';
    const startDate = searchParams.get('startDate') || '';
    const endDate = searchParams.get('endDate') || '';

    let query = 'SELECT * FROM audit_log WHERE 1=1';
    let countQuery = 'SELECT COUNT(*) as total FROM audit_log WHERE 1=1';
    const params: any[] = [];
    const countParams: any[] = [];

    if (tableName) {
      query += ' AND table_name = ?';
      countQuery += ' AND table_name = ?';
      params.push(tableName);
      countParams.push(tableName);
    }
    if (action) {
      query += ' AND action = ?';
      countQuery += ' AND action = ?';
      params.push(action);
      countParams.push(action);
    }
    if (startDate) {
      query += ' AND changed_on >= ?';
      countQuery += ' AND changed_on >= ?';
      params.push(startDate);
      countParams.push(startDate);
    }
    if (endDate) {
      query += ' AND changed_on <= ?';
      countQuery += ' AND changed_on <= ?';
      params.push(endDate);
      countParams.push(endDate);
    }

    query += ' ORDER BY changed_on DESC LIMIT ? OFFSET ?';
    params.push(pageSize, (page - 1) * pageSize);

    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    const [countRows] = await pool.query<RowDataPacket[]>(countQuery, countParams);

    return NextResponse.json({
      data: rows,
      total: countRows[0].total,
      page,
      pageSize,
    });
  } catch (error: any) {
    console.error('Audit log GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch audit log' }, { status: 500 });
  }
}
