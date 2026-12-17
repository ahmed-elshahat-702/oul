import { vi } from "vitest";

type PipelineOp = { key: string };

export class FakeRedis {
  status = "ready";
  private strings = new Map<string, string>();
  private hashes = new Map<string, Map<string, string>>();
  private counters = new Map<string, number>();

  /** When set, every command throws this error (simulates offline Redis). */
  failure: Error | null = null;

  private guard() {
    if (this.failure) throw this.failure;
  }

  reset() {
    this.status = "ready";
    this.strings.clear();
    this.hashes.clear();
    this.counters.clear();
    this.failure = null;
  }

  connect = vi.fn(async () => {
    this.guard();
    this.status = "ready";
  });

  incr = vi.fn(async (key: string) => {
    this.guard();
    const next = (this.counters.get(key) ?? 0) + 1;
    this.counters.set(key, next);
    return next;
  });

  expire = vi.fn<(key: string, seconds: number) => Promise<number>>(async () => {
    this.guard();
    return 1;
  });

  hincrby = vi.fn(async (key: string, field: string, increment: number) => {
    this.guard();
    const hash = this.hashes.get(key) ?? new Map<string, string>();
    const next = Number(hash.get(field) ?? 0) + increment;
    hash.set(field, String(next));
    this.hashes.set(key, hash);
    return next;
  });

  hgetall = vi.fn(async (key: string) => {
    this.guard();
    const hash = this.hashes.get(key);
    if (!hash) return {};
    return Object.fromEntries(hash.entries());
  });

  get = vi.fn(async (key: string) => {
    this.guard();
    return this.strings.get(key) ?? null;
  });

  set = vi.fn<(key: string, value: string, mode?: string, ttl?: number) => Promise<string>>(async (key, value) => {
    this.guard();
    this.strings.set(key, value);
    return "OK";
  });

  pipeline = vi.fn(() => {
    const ops: PipelineOp[] = [];
    const chain = {
      hgetall: (key: string) => {
        ops.push({ key });
        return chain;
      },
      exec: async () => {
        this.guard();
        return Promise.all(
          ops.map(async ({ key }) => {
            const hash = this.hashes.get(key);
            return [null, hash ? Object.fromEntries(hash.entries()) : {}] as [
              Error | null,
              Record<string, string>,
            ];
          }),
        );
      },
    };
    return chain;
  });
}

export const fakeRedis = new FakeRedis();
