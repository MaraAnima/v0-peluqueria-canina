const defaultAdminUiOrigin = 'https://tu-racion-equipo-admin.pages.dev'
const adminApiPath = '/admin/api/:service(auth|rest|storage|realtime|functions)/v1/:path*'

function readHttpsOrigin(name, fallback) {
  const value = process.env[name]?.trim()
  if (!value) return fallback
  const url = new URL(value)
  if (url.protocol !== 'https:' || value.replace(/\/$/, '') !== url.origin) {
    throw new Error(`${name} must be an HTTPS origin without a path`)
  }
  return url.origin
}

function previewApiOrigin() {
  const probe = process.env.VERCEL_ENV === 'preview' ? 'https://tu-racion-api-prueba.marafio2018.workers.dev' : undefined
  return readHttpsOrigin('TR_ADMIN_API_ORIGIN', probe)
}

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
    if (!previewApiOrigin()) return []
    return [{
      source: adminApiPath,
      headers: [{ key: 'Cache-Control', value: 'private, no-store' }],
    }]
  },
  async rewrites() {
    const apiOrigin = previewApiOrigin()
    const uiOrigin = readHttpsOrigin('TR_ADMIN_UI_ORIGIN', defaultAdminUiOrigin)
    const apiRoutes = apiOrigin ? [{
      source: adminApiPath,
      destination: `${apiOrigin}/:service/v1/:path*`,
    }] : []
    return {
      beforeFiles: [
        { source: '/', destination: '/index.html' },
        ...apiRoutes,
        { source: '/admin/', destination: `${uiOrigin}/admin/` },
        { source: '/admin/:path*', destination: `${uiOrigin}/admin/:path*` },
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

