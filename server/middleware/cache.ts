import { Request, Response, NextFunction } from 'express';

// Simple in-memory cache for API responses
interface CacheEntry {
  data: any;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
}

class MemoryCache {
  private cache = new Map<string, CacheEntry>();

  set(key: string, data: any, ttl: number = 5 * 60 * 1000): void { // Default 5 minutes
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    });
  }

  get(key: string): any | null {
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // Check if entry has expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  // Clean up expired entries
  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
      }
    }
  }
}

// Global cache instance
export const cache = new MemoryCache();

// Cache middleware function
export function cacheMiddleware(ttl: number = 5 * 60 * 1000) {
  return (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    const key = `${req.originalUrl}:${JSON.stringify(req.query)}`;

    // Check if we have cached data
    const cachedData = cache.get(key);
    if (cachedData) {
      console.log(`📋 Cache hit for: ${req.originalUrl}`);
      return res.json(cachedData);
    }

    // Store original send method
    const originalSend = res.send.bind(res);

    // Override send method to cache response
    res.send = (data: any) => {
      try {
        const responseData = JSON.parse(data);
        cache.set(key, responseData, ttl);
        console.log(`💾 Cached response for: ${req.originalUrl}`);
      } catch (error) {
        // If data is not JSON, don't cache it
        console.log(`⚠️ Could not cache non-JSON response for: ${req.originalUrl}`);
      }

      return originalSend(data);
    };

    next();
  };
}

// Cache invalidation helper
export function invalidateCache(pattern: string): void {
  // Simple pattern matching for cache keys
  for (const key of cache['cache'].keys()) {
    if (key.includes(pattern)) {
      cache.delete(key);
      console.log(`🗑️ Invalidated cache for pattern: ${pattern}`);
    }
  }
}

// Selective cache middleware for specific routes
export const cacheMiddlewareSelective = {
  // Cache dashboard data for 2 minutes
  dashboard: cacheMiddleware(2 * 60 * 1000),

  // Cache education content for 10 minutes
  education: cacheMiddleware(10 * 60 * 1000),

  // Cache patient data for 3 minutes
  patient: cacheMiddleware(3 * 60 * 1000),

  // Cache protocols for 15 minutes (they don't change often)
  protocols: cacheMiddleware(15 * 60 * 1000),

  // No cache for real-time data
  realtime: (req: Request, res: Response, next: NextFunction) => next(),
};

// Cache cleanup interval (every 5 minutes)
setInterval(() => {
  cache.cleanup();
  console.log('🧹 Cache cleanup completed');
}, 5 * 60 * 1000);
