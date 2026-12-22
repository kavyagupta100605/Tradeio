import { NextRequest, NextResponse } from 'next/server';
import {
  deleteDbSessionByRawToken,
  getSessionCookieName,
} from '@/server/services/auth.service';

export async function POST(request: NextRequest) {
  const cookieName = getSessionCookieName();
  const rawToken = request.cookies.get(cookieName)?.value;

  if (rawToken) {
    await deleteDbSessionByRawToken(rawToken);
  }

  const response = NextResponse.json({ status: 'signed_out' }, { status: 200 });
  response.cookies.set(cookieName, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
