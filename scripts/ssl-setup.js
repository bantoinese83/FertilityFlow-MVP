#!/usr/bin/env node

/**
 * SSL setup script for FertilityFlow MVP
 * Creates self-signed SSL certificates for development
 * For production, use Let's Encrypt or commercial SSL certificates
 */

import { execSync } from 'child_process';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

// Load environment variables
config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const SSL_CERT_PATH = process.env.SSL_CERT_PATH || './ssl/certs/fertilityflow.crt';
const SSL_KEY_PATH = process.env.SSL_KEY_PATH || './ssl/private/fertilityflow.key';
const NODE_ENV = process.env.NODE_ENV || 'development';

function ensureSSLDirectories() {
  const certDir = dirname(SSL_CERT_PATH);
  const keyDir = dirname(SSL_KEY_PATH);

  if (!fs.existsSync(certDir)) {
    fs.mkdirSync(certDir, { recursive: true });
    console.log(`📁 Created SSL cert directory: ${certDir}`);
  }

  if (!fs.existsSync(keyDir)) {
    fs.mkdirSync(keyDir, { recursive: true });
    console.log(`📁 Created SSL key directory: ${keyDir}`);
  }
}

function createSelfSignedCertificate() {
  const certPath = SSL_CERT_PATH;
  const keyPath = SSL_KEY_PATH;

  // Check if certificates already exist
  if (fs.existsSync(certPath) && fs.existsSync(keyPath)) {
    console.log('✅ SSL certificates already exist');
    return;
  }

  console.log('🔐 Creating self-signed SSL certificate...');

  try {
    // Generate private key
    execSync(`openssl genrsa -out "${keyPath}" 2048`, { stdio: 'inherit' });

    // Create certificate signing request
    const subject = '/C=US/ST=State/L=City/O=Organization/CN=fertilityflow.local';
    execSync(`openssl req -new -key "${keyPath}" -out "${certPath}.csr" -subj "${subject}"`, { stdio: 'inherit' });

    // Generate self-signed certificate
    execSync(`openssl x509 -req -days 365 -in "${certPath}.csr" -signkey "${keyPath}" -out "${certPath}"`, { stdio: 'inherit' });

    // Clean up CSR file
    if (fs.existsSync(`${certPath}.csr`)) {
      fs.unlinkSync(`${certPath}.csr`);
    }

    console.log('✅ Self-signed SSL certificate created successfully');
    console.log(`📄 Certificate: ${certPath}`);
    console.log(`🔑 Private Key: ${keyPath}`);

  } catch (error) {
    console.error('❌ Failed to create SSL certificate:', error.message);
    console.log('');
    console.log('🔧 Manual SSL Setup Instructions:');
    console.log('1. Install OpenSSL if not already installed');
    console.log('2. Generate private key: openssl genrsa -out fertilityflow.key 2048');
    console.log('3. Generate certificate: openssl req -new -x509 -key fertilityflow.key -out fertilityflow.crt -days 365');
    process.exit(1);
  }
}

function setupProductionSSL() {
  if (NODE_ENV !== 'production') return;

  console.log('🚀 Setting up production SSL...');

  // For production, you would typically:
  // 1. Use Let's Encrypt for free SSL certificates
  // 2. Use a commercial SSL provider
  // 3. Configure automatic certificate renewal

  const productionSSLScript = `#!/bin/bash
# Production SSL setup script
# This would be run on your production server

echo "Setting up production SSL certificates..."

# Install certbot (Let's Encrypt)
# sudo apt-get install certbot

# Get SSL certificate from Let's Encrypt
# sudo certbot certonly --standalone -d fertilityflow.com -d www.fertilityflow.com

# Configure automatic renewal
# sudo crontab -e
# Add: 0 3 * * * certbot renew --quiet

echo "Production SSL setup complete"
`;

  console.log('📝 Production SSL Setup Notes:');
  console.log('For production deployment, consider:');
  console.log('1. Let\'s Encrypt (free SSL certificates)');
  console.log('2. Commercial SSL providers (DigiCert, GlobalSign, etc.)');
  console.log('3. Certificate auto-renewal setup');
  console.log('4. SSL configuration in your web server (nginx, Apache)');
}

function createSSLConfig() {
  const sslConfig = {
    development: {
      cert: SSL_CERT_PATH,
      key: SSL_KEY_PATH,
      description: 'Self-signed certificate for development',
    },
    production: {
      cert: '/etc/letsencrypt/live/fertilityflow.com/fullchain.pem',
      key: '/etc/letsencrypt/live/fertilityflow.com/privkey.pem',
      description: 'Let\'s Encrypt certificate for production',
    },
  };

  const configPath = './server/config/ssl.json';
  const configDir = dirname(configPath);

  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }

  fs.writeFileSync(configPath, JSON.stringify(sslConfig, null, 2));
  console.log(`📋 Created SSL configuration: ${configPath}`);
}

function updateServerForSSL() {
  // Update server configuration to support HTTPS
  const serverConfigPath = './server/config/server.js';

  const serverConfig = `module.exports = {
  http: {
    port: process.env.PORT || 3000,
    host: process.env.HOST || '0.0.0.0',
  },
  https: {
    port: process.env.HTTPS_PORT || 3443,
    host: process.env.HOST || '0.0.0.0',
    ssl: {
      cert: process.env.SSL_CERT_PATH || './ssl/certs/fertilityflow.crt',
      key: process.env.SSL_KEY_PATH || './ssl/private/fertilityflow.key',
    },
  },
  sslRedirect: process.env.NODE_ENV === 'production',
};`;

  const configDir = dirname(serverConfigPath);
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }

  fs.writeFileSync(serverConfigPath, serverConfig);
  console.log(`📝 Created server SSL configuration: ${serverConfigPath}`);
}

function createDockerfileSSL() {
  // Update Dockerfile to handle SSL certificates
  const dockerfilePath = './Dockerfile';

  if (fs.existsSync(dockerfilePath)) {
    let dockerfileContent = fs.readFileSync(dockerfilePath, 'utf8');

    const sslSetup = `
# SSL Setup
RUN mkdir -p /ssl/certs /ssl/private
COPY ssl/certs/fertilityflow.crt /ssl/certs/
COPY ssl/private/fertilityflow.key /ssl/private/
RUN chmod 600 /ssl/private/fertilityflow.key
`;

    if (!dockerfileContent.includes('SSL Setup')) {
      dockerfileContent = dockerfileContent.replace(
        /# Health check/g,
        `${sslSetup}\n\n# Health check`
      );
      fs.writeFileSync(dockerfilePath, dockerfileContent);
      console.log('📝 Added SSL setup to Dockerfile');
    }
  }
}

async function main() {
  console.log('🚀 Setting up SSL certificates for FertilityFlow...');

  try {
    ensureSSLDirectories();
    createSelfSignedCertificate();
    setupProductionSSL();
    createSSLConfig();
    updateServerForSSL();
    createDockerfileSSL();

    console.log('🎉 SSL setup completed successfully!');
    console.log('');
    console.log('📋 SSL Configuration Summary:');
    console.log(`- Certificate: ${SSL_CERT_PATH}`);
    console.log(`- Private Key: ${SSL_KEY_PATH}`);
    console.log(`- Environment: ${NODE_ENV}`);
    console.log('');
    console.log('🔧 Next Steps:');
    console.log('1. For development: Use self-signed certificate (browsers will show warnings)');
    console.log('2. For production: Replace with Let\'s Encrypt or commercial SSL certificate');
    console.log('3. Update SSL paths in environment variables');
    console.log('4. Configure your web server (nginx/Apache) for SSL termination');

  } catch (error) {
    console.error('❌ SSL setup failed:', error);
    process.exit(1);
  }
}

// Run setup if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { main as setupSSL };
