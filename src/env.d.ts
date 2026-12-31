interface D1Result<T = Record<string, unknown>> {
  results: T[];
  meta: {
    changes: number;
    last_row_id: number;
  };
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(column?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
}

interface Env {
  REVIEW_MAIL: import("@cloudflare/workers-types").SendEmail;
  REVIEW_RECIPIENT?: string;
  FEEDBACK: import("@cloudflare/workers-types").R2Bucket;
  TURNSTILE_SECRET_KEY?: string;
  TURNSTILE_SITE_KEY?: string;
  BLOG: D1Database;
}

declare module 'cloudflare:workers' {
  export const env: Env;
}

interface SubtleCrypto {
  timingSafeEqual(a: ArrayBuffer | ArrayBufferView, b: ArrayBuffer | ArrayBufferView): boolean;
}

declare namespace App {
  interface Locals {
    showGbp: boolean;
    footerContacts: import('./lib/contacts').MessengerLink[];
    socialContacts: import('./lib/contacts').ContactCard[];
  }
}
