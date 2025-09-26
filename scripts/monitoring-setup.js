#!/usr/bin/env node

/**
 * Monitoring setup script for FertilityFlow MVP
 * Configures application monitoring, logging, and health checks
 */

import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

// Load environment variables
config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const LOG_LEVEL = process.env.LOG_LEVEL || 'info';
const LOG_FILE_PATH = process.env.LOG_FILE_PATH || './logs/app.log';
const NODE_ENV = process.env.NODE_ENV || 'development';

function createLogDirectory() {
  const logDir = dirname(LOG_FILE_PATH);
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
    console.log(`📁 Created log directory: ${logDir}`);
  }
}

function createWinstonConfig() {
  const winstonConfig = {
    level: LOG_LEVEL,
    format: {
      json: true,
      timestamp: 'YYYY-MM-DD HH:mm:ss',
    },
    defaultMeta: { service: 'fertilityflow' },
    transports: [
      new (await import('winston')).transports.File({
        filename: LOG_FILE_PATH,
      }),
      new (await import('winston')).transports.Console({
        format: (await import('winston')).format.combine(
          (await import('winston')).format.colorize(),
          (await import('winston')).format.simple()
        ),
      }),
    ],
  };

  if (NODE_ENV === 'production') {
    winstonConfig.transports.push(
      new (await import('winston-daily-rotate-file'))({
        filename: LOG_FILE_PATH.replace('.log', '-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        maxSize: '20m',
        maxFiles: '14d',
      })
    );
  }

  const configPath = './server/config/winston.js';
  const configDir = dirname(configPath);

  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }

  fs.writeFileSync(
    configPath,
    `module.exports = ${JSON.stringify(winstonConfig, null, 2)};`
  );

  console.log(`📝 Created Winston configuration: ${configPath}`);
}

function createHealthCheckEndpoint() {
  const healthCheckCode = `import { Request, Response } from 'express';
import { db } from '../db/config';

export const healthCheck = async (req: Request, res: Response) => {
  try {
    // Check database connection
    await db.execute(sql\`SELECT 1\`);

    // Check environment
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
      version: process.env.npm_package_version,
      database: 'connected',
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
      },
    };

    res.status(200).json(health);
  } catch (error) {
    const health = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message,
      database: 'disconnected',
    };

    res.status(503).json(health);
  }
};`;

  const healthDir = './server/routes';
  if (!fs.existsSync(healthDir)) {
    fs.mkdirSync(healthDir, { recursive: true });
  }

  fs.writeFileSync(join(healthDir, 'health.ts'), healthCheckCode);
  console.log('📝 Created health check endpoint');
}

function createPrometheusMetrics() {
  if (NODE_ENV !== 'production') return;

  const metricsCode = `import { Request, Response } from 'express';
import { register } from 'prom-client';

// Create metrics
const httpRequestsTotal = new (await import('prom-client')).Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

const httpRequestDuration = new (await import('prom-client')).Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route'],
});

const dbConnectionsActive = new (await import('prom-client')).Gauge({
  name: 'db_connections_active',
  help: 'Number of active database connections',
});

export const metricsMiddleware = (req: Request, res: Response, next: Function) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;

    httpRequestsTotal
      .labels(req.method, req.route?.path || req.path, res.statusCode.toString())
      .inc();

    httpRequestDuration
      .labels(req.method, req.route?.path || req.path)
      .observe(duration);
  });

  next();
};

export const getMetrics = async (req: Request, res: Response) => {
  try {
    res.set('Content-Type', register.contentType);
    const metrics = await register.metrics();
    res.end(metrics);
  } catch (ex) {
    res.status(500).end(ex.message);
  }
};`;

  const metricsDir = './server/middleware';
  if (!fs.existsSync(metricsDir)) {
    fs.mkdirSync(metricsDir, { recursive: true });
  }

  fs.writeFileSync(join(metricsDir, 'metrics.ts'), metricsCode);
  console.log('📊 Created Prometheus metrics setup');
}

function createDockerHealthcheck() {
  const dockerfilePath = './Dockerfile';

  if (fs.existsSync(dockerfilePath)) {
    const dockerfileContent = fs.readFileSync(dockerfilePath, 'utf8');
    const healthcheckDirective = `
# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \\
  CMD curl -f http://localhost:3000/health || exit 1
`;

    if (!dockerfileContent.includes('HEALTHCHECK')) {
      fs.appendFileSync(dockerfilePath, healthcheckDirective);
      console.log('🏥 Added Docker healthcheck to Dockerfile');
    }
  }
}

function createMonitoringConfig() {
  const monitoringConfig = {
    application: {
      name: 'FertilityFlow MVP',
      version: process.env.npm_package_version || '1.0.0',
      environment: NODE_ENV,
    },
    logging: {
      level: LOG_LEVEL,
      file: LOG_FILE_PATH,
      retentionDays: 30,
    },
    health: {
      endpoint: '/health',
      checks: ['database', 'memory', 'uptime'],
    },
    metrics: {
      prometheus: NODE_ENV === 'production' ? {
        endpoint: '/metrics',
        enabled: true,
      } : { enabled: false },
    },
    alerts: {
      enabled: NODE_ENV === 'production',
      email: process.env.ALERT_EMAIL,
      thresholds: {
        errorRate: 0.05, // 5%
        responseTime: 2000, // 2 seconds
        memoryUsage: 0.9, // 90%
      },
    },
  };

  const configPath = './server/config/monitoring.json';
  const configDir = dirname(configPath);

  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }

  fs.writeFileSync(configPath, JSON.stringify(monitoringConfig, null, 2));
  console.log(`📋 Created monitoring configuration: ${configPath}`);
}

async function main() {
  console.log('🚀 Setting up FertilityFlow monitoring...');

  try {
    createLogDirectory();
    createWinstonConfig();
    createHealthCheckEndpoint();
    await createPrometheusMetrics();
    createDockerHealthcheck();
    createMonitoringConfig();

    console.log('🎉 Monitoring setup completed successfully!');
    console.log('');
    console.log('📋 Monitoring Features Configured:');
    console.log('✅ Winston logging with file rotation');
    console.log('✅ Health check endpoint (/health)');
    console.log('✅ Prometheus metrics (production only)');
    console.log('✅ Docker health checks');
    console.log('✅ Application monitoring configuration');
    console.log('');
    console.log('📊 Access Points:');
    console.log('- Health Check: http://localhost:3000/health');
    console.log('- Metrics: http://localhost:3000/metrics (production)');
    console.log('- Logs: Check configured log file path');

  } catch (error) {
    console.error('❌ Monitoring setup failed:', error);
    process.exit(1);
  }
}

// Run setup if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { main as setupMonitoring };
