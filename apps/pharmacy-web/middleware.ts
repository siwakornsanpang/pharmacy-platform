import { NextResponse, NextRequest } from 'next/server';
import { safeReturnTo } from '@/lib/navigation/safe-return-to';
import { PHARMACY_SESSION_COOKIE, readPharmacySession } from '@/lib/server/pharmacy-auth/session';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // This cookie is only a navigation hint. API routes still verify the opaque
  // server-side session before returning any member data.
  const isLoggedIn = Boolean(request.cookies.get(PHARMACY_SESSION_COOKIE)?.value);

  // Match both the public URL and the underlying App Router path.
  const isPublicEService = /^\/(?:service|04_service)\/e-service\/request-password(?:\/|$)/.test(pathname);
  if (/^\/(?:service|04_service)\/e-service(?:\/|$)/.test(pathname) && !isPublicEService) {
    const session = isLoggedIn ? readPharmacySession(request) : null;
    if (session?.status === 'valid') {
      const hasLicense = Boolean(session.identity.pharmacistLicense.trim());
      const isAllowedForUnlicensed =
        /^\/(?:service|04_service)\/e-service\/?$/.test(pathname) ||
        /^\/(?:service|04_service)\/e-service\/sap-12(?:\/|$)/.test(pathname);
      if (!hasLicense && !isAllowedForUnlicensed) {
        const serviceHome = new URL('/service', request.url);
        const blocked = NextResponse.redirect(serviceHome);
        blocked.headers.set('Cache-Control', 'private, no-store');
        return blocked;
      }
      // Licensed pharmacists are already members. Status, delivery and history of an old request stay open.
      const isMembershipForm =
        /^\/(?:service|04_service)\/e-service\/sap-12(?:\/(?:apply|evidence|payment))?\/?$/.test(pathname);
      if (hasLicense && isMembershipForm) {
        const blocked = NextResponse.redirect(new URL('/service', request.url));
        blocked.headers.set('Cache-Control', 'private, no-store');
        return blocked;
      }
      const response = NextResponse.next();
      response.headers.set('Cache-Control', 'private, no-store');
      return response;
    }

    const publicPath = pathname.replace(/^\/04_service\//, '/service/');
    const login = new URL('/login', request.url);
    login.searchParams.set('returnTo', safeReturnTo(`${publicPath}${request.nextUrl.search}`));
    const response = NextResponse.redirect(login);
    response.headers.set('Cache-Control', 'private, no-store');
    if (session?.status === 'stale') response.cookies.delete(PHARMACY_SESSION_COOKIE);
    return response;
  }

  // 1. Root redirect
  if (pathname === '/') {
    return NextResponse.redirect(new URL('/home', request.url));
  }

  // 2. Auth-based Rewrites for overlapping routes (home, service, meeting)
  if (isLoggedIn) {
    if (pathname === '/home') {
      return NextResponse.rewrite(new URL('/member-home', request.url));
    }
    if (pathname === '/service') {
      return NextResponse.rewrite(new URL('/member-service', request.url));
    }
    if (pathname === '/meeting') {
      return NextResponse.rewrite(new URL('/member-meeting', request.url));
    }
  }

  // 3. Protection for Member-only routes
  if (/^\/(?:meeting|05_meeting)\/[\w-]+\/(?:checkout|payment|success)\/?$/.test(pathname)) {
    const response = NextResponse.next();
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }
  const memberRoutes = ['/profile', '/learning', '/careers', '/tools', '/store', '/member-home', '/member-service', '/member-meeting', '/04_member-meeting'];
  if (memberRoutes.some(route => pathname.startsWith(route)) && !isLoggedIn) {
    const login = new URL('/login', request.url);
    login.searchParams.set('returnTo', `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(login);
  }

  // 4. Protection for Login (if already logged in, go home)
  if (pathname === '/login' && isLoggedIn) {
    return NextResponse.redirect(new URL(safeReturnTo(request.nextUrl.searchParams.get('returnTo')), request.url));
  }

  return NextResponse.next();
}

// Config to match all routes except static files
export const config = {
  runtime: 'nodejs',
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images (local images)
     */
    '/((?!api|_next|favicon.ico|images).*)',
  ],
};
