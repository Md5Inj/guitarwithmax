export const partSize = 10_000_000;
export const maxFileSize = 500_000_000;
export const maxParts = maxFileSize / partSize;
export const testSite = '1x00000000000000000000AA';
export function localTest(host: string) {
  return import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(host);
}
