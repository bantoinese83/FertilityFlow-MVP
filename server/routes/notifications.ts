import { RequestHandler } from "express";
import { z } from "zod";
import { db } from "../db/config";
import { notificationPreferences } from "../db/schema";
import { eq } from "drizzle-orm";

// Validation schemas
const updateNotificationPreferencesSchema = z.object({
  emailEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  medicationReminders: z.boolean().optional(),
  appointmentReminders: z.boolean().optional(),
  appointmentReminders24h: z.boolean().optional(),
  appointmentReminders1h: z.boolean().optional(),
  educationalContent: z.boolean().optional(),
  systemAnnouncements: z.boolean().optional(),
  timezone: z.string().optional(),
  reminderTiming: z.object({
    medicationBeforeMinutes: z.number().min(0).max(1440), // 0 minutes to 24 hours
    appointmentBeforeHours: z.number().min(0).max(168), // 0 hours to 1 week
  }).optional(),
});

// Get user's notification preferences
export const getNotificationPreferences: RequestHandler = async (req, res) => {
  try {
    if (!req.user?.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const [preferences] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, req.user?.userId))
      .limit(1);

    if (!preferences) {
      // Create default preferences if none exist
      const [newPreferences] = await db
        .insert(notificationPreferences)
        .values({
          userId: req.user?.userId,
        })
        .returning();

      return res.json(newPreferences);
    }

    res.json(preferences);
  } catch (error) {
    console.error('Error fetching notification preferences:', error);
    res.status(500).json({ error: 'Failed to fetch notification preferences' });
  }
};

// Update user's notification preferences
export const updateNotificationPreferences: RequestHandler = async (req, res) => {
  try {
    if (!req.user?.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const validatedData = updateNotificationPreferencesSchema.parse(req.body);

    // Check if preferences exist
    const [existingPreferences] = await db
      .select()
      .from(notificationPreferences)
      .where(eq(notificationPreferences.userId, req.user?.userId))
      .limit(1);

    let updatedPreferences;

    if (existingPreferences) {
      // Update existing preferences
      [updatedPreferences] = await db
        .update(notificationPreferences)
        .set({
          ...validatedData,
          updatedAt: new Date()
        })
        .where(eq(notificationPreferences.userId, req.user?.userId))
        .returning();
    } else {
      // Create new preferences
      [updatedPreferences] = await db
        .insert(notificationPreferences)
        .values({
          userId: req.user?.userId,
          ...validatedData,
        })
        .returning();
    }

    res.json(updatedPreferences);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Error updating notification preferences:', error);
    res.status(500).json({ error: 'Failed to update notification preferences' });
  }
};
