export const partSize = 16 * 1024 * 1024;
export const maxParts = 256;
export const testSite = '1x00000000000000000000AA';
export function localTest(host: string) {
  return import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(host);
}
