const adminUiOrigin = 'https://tu-racion-equipo-admin.pages.dev'
const adminApiOrigin = 'https://tu-racion-admin-api.marafio2018.workers.dev'
const adminApiPath = '/admin/api/:service(auth|rest|storage|realtime|functions)/v1/:path*'

/** @type {import('next').NextConfig} */
const nextConfig = {
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [{
      source: '/:admin(admin(?!/))',
      destination: '/admin/',
      permanent: false,
    }, {
      source: '/:path((?!admin(?:/|$)).*[^/])/',
      destination: '/:path',
      permanent: true,
    }, {
      source: '/index.html',
      destination: '/',
      permanent: true,
    }, {
      source: '/:path*',
      has: [{ type: 'host', value: 'v0-peluqueria-canina\\.vercel\\.app' }],
      destination: 'https://peluqueria.turacion.com.uy/:path*',
      permanent: true,
    }]
  },
  async headers() {
    return [{ source: adminApiPath, headers: [{ key: 'Cache-Control', value: 'private, no-store' }] }]
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/', destination: '/index.html' },
        { source: adminApiPath, destination: `${adminApiOrigin}/:service/v1/:path*` },
        { source: '/admin/', destination: `${adminUiOrigin}/admin/` },
        { source: '/admin/marcas/', destination: `${adminUiOrigin}/admin/marcas/` },
        { source: '/admin/:path*', destination: `${adminUiOrigin}/admin/:path*` },
      ],
    }
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
