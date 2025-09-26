#!/usr/bin/env node

/**
 * Database backup script for FertilityFlow MVP
 * Creates encrypted backups of the PostgreSQL database
 */

import { execSync } from 'child_process';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';
import crypto from 'crypto';

// Load environment variables
config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const DATABASE_URL = process.env.DATABASE_URL;
const BACKUP_PATH = process.env.BACKUP_PATH || './backups';
const BACKUP_RETENTION_DAYS = parseInt(process.env.BACKUP_RETENTION_DAYS || '30');

if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL environment variable is required');
  process.exit(1);
}

// Extract database name from connection string
const databaseName = DATABASE_URL.split('/').pop()?.split('?')[0];
if (!databaseName) {
  console.error('❌ Could not extract database name from DATABASE_URL');
  process.exit(1);
}

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupFileName = `fertilityflow-backup-${timestamp}.sql`;
const backupFilePath = join(BACKUP_PATH, backupFileName);

function ensureBackupDirectory() {
  if (!fs.existsSync(BACKUP_PATH)) {
    fs.mkdirSync(BACKUP_PATH, { recursive: true });
    console.log(`📁 Created backup directory: ${BACKUP_PATH}`);
  }
}

function createBackup() {
  console.log(`🗄️ Creating backup of database: ${databaseName}`);
  console.log(`📄 Backup file: ${backupFilePath}`);

  try {
    // Create pg_dump command
    const pgDumpCommand = `pg_dump "${DATABASE_URL}" --no-password --clean --if-exists --no-owner --no-privileges --verbose`;

    // Execute backup
    execSync(pgDumpCommand, { stdio: 'inherit' });

    console.log('✅ Database backup created successfully');

    // Verify backup file was created
    if (fs.existsSync(backupFilePath)) {
      const stats = fs.statSync(backupFilePath);
      console.log(`📊 Backup file size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
    }

  } catch (error) {
    console.error('❌ Failed to create database backup:', error.message);
    process.exit(1);
  }
}

function encryptBackup() {
  if (!fs.existsSync(backupFilePath)) {
    console.log('⚠️ No backup file found to encrypt');
    return;
  }

  const encryptionKey = process.env.BACKUP_ENCRYPTION_KEY;
  if (!encryptionKey) {
    console.log('⚠️ No BACKUP_ENCRYPTION_KEY provided, skipping encryption');
    return;
  }

  console.log('🔐 Encrypting backup file...');

  try {
    const cipher = crypto.createCipher('aes-256-cbc', encryptionKey);
    const input = fs.createReadStream(backupFilePath);
    const output = fs.createWriteStream(`${backupFilePath}.enc`);

    input.pipe(cipher).pipe(output);

    output.on('finish', () => {
      // Remove unencrypted backup
      fs.unlinkSync(backupFilePath);
      console.log('✅ Backup encrypted successfully');
      console.log(`📄 Encrypted file: ${backupFilePath}.enc`);
    });

  } catch (error) {
    console.error('❌ Failed to encrypt backup:', error.message);
  }
}

function cleanupOldBackups() {
  if (!fs.existsSync(BACKUP_PATH)) return;

  console.log(`🧹 Cleaning up backups older than ${BACKUP_RETENTION_DAYS} days...`);

  const files = fs.readdirSync(BACKUP_PATH);
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - BACKUP_RETENTION_DAYS);

  let deletedCount = 0;

  files.forEach(file => {
    if (file.startsWith('fertilityflow-backup-') && (file.endsWith('.sql') || file.endsWith('.sql.enc'))) {
      const filePath = join(BACKUP_PATH, file);
      const stats = fs.statSync(filePath);
      const fileDate = new Date(stats.mtime);

      if (fileDate < cutoffDate) {
        fs.unlinkSync(filePath);
        console.log(`🗑️ Deleted old backup: ${file}`);
        deletedCount++;
      }
    }
  });

  console.log(`✅ Cleanup completed. Deleted ${deletedCount} old backup files.`);
}

function compressBackup() {
  if (!fs.existsSync(backupFilePath)) {
    console.log('⚠️ No backup file found to compress');
    return;
  }

  console.log('🗜️ Compressing backup file...');

  try {
    const gzipCommand = `gzip -9 "${backupFilePath}"`;
    execSync(gzipCommand, { stdio: 'inherit' });

    console.log('✅ Backup compressed successfully');
    console.log(`📄 Compressed file: ${backupFilePath}.gz`);

  } catch (error) {
    console.error('❌ Failed to compress backup:', error.message);
  }
}

async function main() {
  console.log('🚀 Starting FertilityFlow database backup...');

  try {
    ensureBackupDirectory();
    createBackup();
    compressBackup();
    encryptBackup();
    cleanupOldBackups();

    console.log('🎉 Database backup completed successfully!');
    console.log('');
    console.log('📋 Backup Summary:');
    console.log(`- Database: ${databaseName}`);
    console.log(`- Location: ${BACKUP_PATH}`);
    console.log(`- Retention: ${BACKUP_RETENTION_DAYS} days`);

  } catch (error) {
    console.error('❌ Database backup failed:', error);
    process.exit(1);
  }
}

// Run backup if this script is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { main as createDatabaseBackup };
