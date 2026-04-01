import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  // Token ve Rolü çerezlerden alıyoruz
  const token = request.cookies.get('auth_token')?.value;
  const role = request.cookies.get('user_role')?.value;
  const { pathname } = request.nextUrl;

  console.log("Proxy - Path:", pathname, "Token:", !!token, "Role:", role);

  // Giriş yapmış kullanıcı ana sayfaya gidiyorsa yönlendir
  if (pathname === '/' && token && role) {
    console.log("Proxy - Giriş yapmış, yönlendiriliyor");
    if (role === '1') return NextResponse.redirect(new URL('/admin', request.url));
    if (role === '2') return NextResponse.redirect(new URL('/employee', request.url));
    if (role === '3') return NextResponse.redirect(new URL('/customer', request.url));
  }

  // Token yoksa ve korumalı sayfaya gidiyorsa login'e yönlendir
  if (!token && (pathname.startsWith('/admin') || pathname.startsWith('/employee') || pathname.startsWith('/customer'))) {
    console.log("Proxy - Token yok, login'e yönlendiriliyor");
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Rol bazlı yetkilendirme
  if (pathname.startsWith('/admin') && role !== '1') {
    console.log("Proxy - Admin'e yetkisiz erişim");
    return NextResponse.redirect(new URL('/', request.url));
  }

  if (pathname.startsWith('/employee') && role !== '2') {
    console.log("Proxy - Employee'e yetkisiz erişim");
    return NextResponse.redirect(new URL('/', request.url));
  }
  
  if (pathname.startsWith('/customer') && role !== '3') {
    console.log("Proxy - Customer'a yetkisiz erişim");
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/admin/:path*',
    '/employee/:path*',
    '/customer/:path*'
  ],
};