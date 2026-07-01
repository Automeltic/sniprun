import { createClient, RedisClientType } from 'redis';
import dotenv from 'dotenv';
import logger from './logger';

dotenv.config();

let client: RedisClientType | null = null;
let subscriber: RedisClientType | null = null;

export async function getRedisClient(): Promise<RedisClientType> {
  if (!client) {
    client = createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
    });

    client.on('error', (err) => {
      logger.error('Redis Client Error', err);
    });

    client.on('connect', () => {
      logger.info('Redis client connected');
    });

    await client.connect();
  }
  return client;
}

export async function getRedisSubscriber(): Promise<RedisClientType> {
  if (!subscriber) {
    subscriber = createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
    });

    subscriber.on('error', (err) => {
      logger.error('Redis Subscriber Error', err);
    });

    await subscriber.connect();
  }
  return subscriber;
}

export async function closeRedis(): Promise<void> {
  if (client) {
    await client.quit();
    client = null;
  }
  if (subscriber) {
    await subscriber.quit();
    subscriber = null;
  }
}

export class StreamManager {
  private redis: RedisClientType;

  constructor(redis: RedisClientType) {
    this.redis = redis;
  }

  async publish(runId: string, event: string, data: unknown): Promise<void> {
    const channel = `run:${runId}:stream`;
    const message = JSON.stringify({ event, data, timestamp: Date.now() });
    await this.redis.publish(channel, message);
  }

  async subscribe(runId: string, callback: (event: string, data: unknown) => void): Promise<() => void> {
    const channel = `run:${runId}:stream`;
    const subscriber = await getRedisSubscriber();
    
    await subscriber.subscribe(channel, (message) => {
      try {
        const parsed = JSON.parse(message);
        callback(parsed.event, parsed.data);
      } catch (e) {
        logger.error('Failed to parse stream message', e);
      }
    });

    return async () => {
      await subscriber.unsubscribe(channel);
    };
  }
}

export async function getStreamManager(): Promise<StreamManager> {
  const redis = await getRedisClient();
  return new StreamManager(redis);
}
