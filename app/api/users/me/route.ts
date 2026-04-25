import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import pool from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { name, email, currentPassword, newPassword } = body;

    const userId = (session.user as any).id;

    if (newPassword) {
      // Verify current password
      const [rows] = await pool.query('SELECT password FROM users WHERE user_id = ?', [userId]);
      const user = (rows as any[])[0];

      if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
        return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await pool.query(
        'UPDATE users SET name=?, email=?, password=? WHERE user_id=?',
        [name, email, hashedPassword, userId]
      );
    } else {
      await pool.query(
        'UPDATE users SET name=?, email=? WHERE user_id=?',
        [name, email, userId]
      );
    }

    return NextResponse.json({ message: 'Profile updated' });
  } catch (error: any) {
    console.error('User update error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
