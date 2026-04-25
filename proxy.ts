import { withAuth } from 'next-auth/middleware';

export const proxy = withAuth({
  pages: { signIn: '/auth/signin' },
});

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/api/products/:path*',
    '/api/suppliers/:path*',
    '/api/stock/:path*',
    '/api/stock-transactions/:path*',
    '/api/purchase-orders/:path*',
    '/api/reorder-rules/:path*',
    '/api/reorder/:path*',
    '/api/warehouses/:path*',
    '/api/employees/:path*',
    '/api/analytics/:path*',
    '/api/audit-log/:path*',
    '/api/admin/:path*',
    '/api/dashboard/:path*',
  ],
};
