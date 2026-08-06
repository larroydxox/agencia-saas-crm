import IORedis from "ioredis";

const REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379";

/**
 * BullMQ exige uma conexão ioredis com maxRetriesPerRequest: null pra
 * Workers/QueueEvents (conexões de bloqueio longo). Cada chamador cria a
 * própria instância — não compartilhamos uma única conexão entre Queue e
 * Worker (prática recomendada pelo próprio BullMQ).
 */
export function createRedisConnection() {
  return new IORedis(REDIS_URL, { maxRetriesPerRequest: null });
}
