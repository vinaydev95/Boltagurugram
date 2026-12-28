import { NextRequest, NextResponse } from 'next/server';
import { executeStatement } from '@/lib/db';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
let tableEnsured = false;

async function ensureNewsletterTable(): Promise<void> {
  if (tableEnsured) return;
  await executeStatement(`
    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) NOT NULL UNIQUE,
      source VARCHAR(50) DEFAULT 'website',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  tableEnsured = true;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const source = typeof body.source === 'string' && body.source.trim()
      ? body.source.trim().slice(0, 50)
      : 'website';

    if (!rawEmail || rawEmail.length > 254 || !EMAIL_PATTERN.test(rawEmail)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    await ensureNewsletterTable();
    const result = await executeStatement(
      'INSERT IGNORE INTO newsletter_subscribers (email, source) VALUES (?, ?)',
      [rawEmail, source]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { success: true, alreadySubscribed: true, message: 'You are already subscribed.' },
        { status: 200 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Subscribed successfully!' },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/newsletter error:', error);
    return NextResponse.json(
      { error: 'Unable to save subscription right now. Please try again later.' },
      { status: 500 }
    );
  }
}
