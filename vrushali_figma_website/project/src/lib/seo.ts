import routes from '@/seo/routes.json';

export type SiteRoute = {
  path: string;
  title: string;
  description: string;
  type: 'website' | 'article';
};

export const SITE_ROUTES = routes as SiteRoute[];

export const SITE_URL = (
  (import.meta.env.VITE_SITE_URL as string | undefined)?.trim() ||
  (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173')
).replace(/\/+$/, '');

export function absoluteUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  if (!path.startsWith('/')) path = '/' + path;
  return SITE_URL + path;
}

export function getPageMeta(pathname: string): SiteRoute | undefined {
  const clean = (pathname.split('?')[0].split('#')[0] || '/').replace(/\/+$/, '') || '/';
  return SITE_ROUTES.find((route) => route.path === clean);
}

export const ogImageUrl = absoluteUrl('/og-rayen.jpg');
