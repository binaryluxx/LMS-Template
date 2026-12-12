import Redis from "ioredis";
import env from "../env";

const KEY_PREFIX = "muh:";

export interface CacheStore {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  del(key: string): Promise<void>;
  delPrefix(prefix: string): Promise<void>;
  quit(): Promise<void>;
}

class RedisStore implements CacheStore {
  private client: Redis;
  private warned = false;

  constructor(url: string) {
    this.client = new Redis(url, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 1000)),
    });
    this.client.on("error", () => {
      if (!this.warned) {
         
        console.warn("[cache] Redis tidak terjangkau, permintaan dilanjutkan tanpa cache.");
        this.warned = true;
      }
    });
    // Connected in the background; reads/writes handle failure gracefully.
    this.client.connect().catch(() => undefined);
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await this.client.get(KEY_PREFIX + key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    try {
      await this.client.set(KEY_PREFIX + key, JSON.stringify(value), "EX", ttlSeconds);
    } catch {
      // no-op when Redis is unavailable
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.client.del(KEY_PREFIX + key);
    } catch {
      // no-op
    }
  }

  async delPrefix(prefix: string): Promise<void> {
    try {
      let cursor = "0";
      do {
        const [next, keys] = await this.client.scan(
          cursor,
          "MATCH",
          KEY_PREFIX + prefix + "*",
          "COUNT",
          200,
        );
        cursor = next;
        if (keys.length > 0) {
          await this.client.del(...keys);
        }
      } while (cursor !== "0");
    } catch {
      // no-op
    }
  }

  async quit(): Promise<void> {
    try {
      this.client.disconnect();
    } catch {
      // no-op
    }
  }
}

class MemoryStore implements CacheStore {
  private store = new Map<string, { expiresAt: number; value: string }>();
  private timer: NodeJS.Timeout | null = null;

  private scheduleCleanup(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      const now = Date.now();
      for (const [key, entry] of this.store) {
        if (entry.expiresAt <= now) this.store.delete(key);
      }
      if (this.store.size === 0 && this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    }, 60_000);
    this.timer.unref?.();
  }

  async get<T>(key: string): Promise<T | null> {
    const entry = this.store.get(KEY_PREFIX + key);
    if (!entry) return null;
    if (entry.expiresAt <= Date.now()) {
      this.store.delete(KEY_PREFIX + key);
      return null;
    }
    return JSON.parse(entry.value) as T;
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    this.store.set(KEY_PREFIX + key, {
      expiresAt: Date.now() + ttlSeconds * 1000,
      value: JSON.stringify(value),
    });
    this.scheduleCleanup();
  }

  async del(key: string): Promise<void> {
    this.store.delete(KEY_PREFIX + key);
  }

  async delPrefix(prefix: string): Promise<void> {
    for (const key of this.store.keys()) {
      if (key.startsWith(KEY_PREFIX + prefix)) this.store.delete(key);
    }
  }

  async quit(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    this.store.clear();
  }
}

export const cache: CacheStore = env.REDIS_URL ? new RedisStore(env.REDIS_URL) : new MemoryStore();