import { processReminders } from '../services/reminderService';

// Simple cron-like function that runs every minute
export function startReminderCron() {
  console.log('Starting reminder cron job...');
  
  // Process reminders immediately
  processReminders();
  
  // Then process every minute
  setInterval(() => {
    processReminders();
  }, 60 * 1000); // 60 seconds
}

// For production, you might want to use a proper cron library like node-cron
// or integrate with a cloud scheduler service
