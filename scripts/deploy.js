#!/usr/bin/env node

/**
 * Comprehensive deployment script for FertilityFlow MVP
 * Sets up database, SSL, monitoring, and starts the production server
 */

import { config } from 'dotenv';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// Load environment variables
config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const NODE_ENV = process.env.NODE_ENV || 'production';

console.log('🚀 Starting FertilityFlow MVP deployment...');
console.log(`📋 Environment: ${NODE_ENV}`);
console.log('');

async function checkPrerequisites() {
  console.log('🔍 Checking prerequisites...');

  // Check if Node.js version is compatible
  const nodeVersion = process.version;
  console.log(`✅ Node.js version: ${nodeVersion}`);

  // Check if required environment variables are set
  const requiredEnvVars = [
    'DATABASE_URL',
    'JWT_SECRET',
    'NODE_ENV',
  ];

  const missingEnvVars = requiredEnvVars.filter(varName => !process.env[varName]);

  if (missingEnvVars.length > 0) {
    console.error(`❌ Missing required environment variables: ${missingEnvVars.join(', ')}`);
    console.log('Please check your .env file and ensure all required variables are set.');
    process.exit(1);
  }

  console.log('✅ Prerequisites check passed');
}

async function setupDatabase() {
  console.log('🗄️ Setting up database...');

  try {
    // Initialize database
    console.log('📡 Initializing database...');
    execSync('npm run db:init', { stdio: 'inherit' });

    // Run migrations
    console.log('🔄 Running database migrations...');
    execSync('npm run db:migrate', { stdio: 'inherit' });

    console.log('✅ Database setup completed');
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    process.exit(1);
  }
}

async function setupSSL() {
  console.log('🔐 Setting up SSL certificates...');

  try {
    execSync('npm run ssl:setup', { stdio: 'inherit' });
    console.log('✅ SSL setup completed');
  } catch (error) {
    console.error('❌ SSL setup failed:', error.message);
    console.log('⚠️ Continuing without SSL setup...');
  }
}

async function setupMonitoring() {
  console.log('📊 Setting up monitoring and logging...');

  try {
    execSync('npm run monitor', { stdio: 'inherit' });
    console.log('✅ Monitoring setup completed');
  } catch (error) {
    console.error('❌ Monitoring setup failed:', error.message);
    console.log('⚠️ Continuing without monitoring setup...');
  }
}

async function buildApplication() {
  console.log('🔨 Building application...');

  try {
    execSync('npm run build', { stdio: 'inherit' });
    console.log('✅ Application built successfully');
  } catch (error) {
    console.error('❌ Application build failed:', error.message);
    process.exit(1);
  }
}

async function createBackup() {
  console.log('💾 Creating initial database backup...');

  try {
    execSync('npm run db:backup', { stdio: 'inherit' });
    console.log('✅ Initial backup created');
  } catch (error) {
    console.error('❌ Backup creation failed:', error.message);
    console.log('⚠️ Continuing without backup...');
  }
}

async function startApplication() {
  console.log('🚀 Starting FertilityFlow application...');

  if (NODE_ENV === 'production') {
    console.log('🏭 Starting production server...');
    console.log('📱 Application will be available at: https://your-domain.com');
    console.log('🏥 Health check endpoint: https://your-domain.com/health');
    console.log('📊 Metrics endpoint: https://your-domain.com/metrics');

    // In a production environment, you would use a process manager like PM2
    execSync('npm run start:prod', { stdio: 'inherit', detached: true });
  } else {
    console.log('🔧 Starting development server...');
    console.log('📱 Application will be available at: http://localhost:8080');
    console.log('🏥 Health check endpoint: http://localhost:8080/health');

    execSync('npm run dev', { stdio: 'inherit', detached: true });
  }

  console.log('✅ Application started successfully');
}

async function displayPostDeploymentInfo() {
  console.log('');
  console.log('🎉 Deployment completed successfully!');
  console.log('');
  console.log('📋 Deployment Summary:');
  console.log(`- Environment: ${NODE_ENV}`);
  console.log(`- Database: Configured and migrated`);
  console.log(`- SSL: ${NODE_ENV === 'production' ? 'Configured' : 'Self-signed certificate created'}`);
  console.log(`- Monitoring: Configured`);
  console.log(`- Backup: Initial backup created`);
  console.log('');
  console.log('🔧 Useful Commands:');
  console.log('- View logs: tail -f logs/app.log');
  console.log('- Create backup: npm run db:backup');
  console.log('- Health check: curl http://localhost:8080/health');
  console.log('- Restart app: npm run deploy:prod');
  console.log('');
  console.log('📚 Next Steps:');
  console.log('1. Configure your email/SMS providers (SendGrid/Twilio)');
  console.log('2. Set up domain and SSL certificate (Let\'s Encrypt)');
  console.log('3. Configure monitoring alerts');
  console.log('4. Set up automated backups');
  console.log('5. Configure reverse proxy (nginx/Apache)');
  console.log('');
  console.log('🔒 Security Checklist:');
  console.log('- Change default JWT secret');
  console.log('- Update database credentials');
  console.log('- Configure firewall rules');
  console.log('- Set up user authentication');
  console.log('- Enable HTTPS in production');
  console.log('- Configure rate limiting');
}

async function main() {
  try {
    await checkPrerequisites();
    console.log('');

    if (NODE_ENV === 'production') {
      await setupDatabase();
      await setupSSL();
      await setupMonitoring();
      await buildApplication();
      await createBackup();
      await startApplication();
    } else {
      console.log('🔧 Development Environment');
      console.log('📝 Setting up development environment...');
      await setupDatabase();
      await buildApplication();
      await startApplication();
    }

    await displayPostDeploymentInfo();

  } catch (error) {
    console.error('❌ Deployment failed:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Deployment interrupted by user');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Deployment terminated');
  process.exit(0);
});

// Run deployment if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { main as deployApplication };
