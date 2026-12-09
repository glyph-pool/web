declare global {
  namespace App {
    interface Error {
      code?: string;
    }

    interface Locals {}

    interface PageData {}

    interface Platform {
      env?: Record<string, string | undefined>;
      context?: {
        waitUntil(promise: Promise<unknown>): void;
      };
    }
  }
}

export {};
