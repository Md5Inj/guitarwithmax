const prefixes = [
  '/wp-admin',
  '/wp-content',
  '/wp-includes',
  '/wp-json',
  '/wordpress',
  '/xmlrpc',
  '/phpmyadmin',
  '/pma',
  '/myadmin',
  '/administrator',
  '/cgi-bin',
  '/vendor/phpunit',
  '/actuator',
  '/.env',
  '/.git',
  '/.svn',
  '/.hg',
  '/.aws',
  '/.docker',
];

function matchesPrefix(path: string, prefix: string) {
  return path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}.`);
}

export function isScannerPath(pathname: string) {
  const path = pathname.toLowerCase();
  if (path.endsWith('.php') || path.includes('.php/')) return true;
  return prefixes.some((prefix) => matchesPrefix(path, prefix));
}
