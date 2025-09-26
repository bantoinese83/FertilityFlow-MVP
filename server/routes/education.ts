import { RequestHandler } from "express";
import { z } from "zod";
import { db } from "../db/config";
import { educationContent, patientProgress } from "../db/schema";
import { eq, desc, and, or, ilike } from "drizzle-orm";
import { invalidateCache } from "../middleware/cache";

// Validation schemas
const createEducationContentSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().min(1),
  contentType: z.enum(['article', 'video', 'infographic', 'external_link']),
  category: z.enum(['ivf_basics', 'medication_guide', 'cycle_stages', 'lifestyle', 'emotional_support']),
  contentUrl: z.string().url().optional(),
  contentBody: z.string().optional(),
  thumbnailUrl: z.string().url().optional(),
  tags: z.array(z.string()).optional(),
  isPublished: z.boolean().default(true),
});

const updateEducationContentSchema = createEducationContentSchema.partial();

const trackProgressSchema = z.object({
  contentId: z.string().uuid(),
  progressType: z.enum(['content_viewed', 'quiz_completed', 'milestone_reached']),
  progressValue: z.number().min(0).max(100).default(0),
  notes: z.string().optional(),
});

// Get all education content (public for patients, all for providers)
export const getEducationContent: RequestHandler = async (req, res) => {
  try {
    const { category, contentType, search, limit = 20, offset = 0 } = req.query;

    let whereConditions = [];

    // Only show published content to patients
    if (req.user.role === 'patient') {
      whereConditions.push(eq(educationContent.isPublished, true));
    }

    if (category) {
      whereConditions.push(eq(educationContent.category, category as string));
    }

    if (contentType) {
      whereConditions.push(eq(educationContent.contentType, contentType as string));
    }

    if (search) {
      whereConditions.push(
        or(
          ilike(educationContent.title, `%${search}%`),
          ilike(educationContent.description, `%${search}%`)
        )
      );
    }

    const content = await db
      .select()
      .from(educationContent)
      .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
      .orderBy(desc(educationContent.createdAt))
      .limit(Number(limit))
      .offset(Number(offset));

    // Increment view count for each content item (only for patients)
    if (req.user.role === 'patient') {
      for (const item of content) {
        await db
          .update(educationContent)
          .set({
            viewCount: (item.viewCount || 0) + 1,
            updatedAt: new Date()
          })
          .where(eq(educationContent.id, item.id));
      }
    }

    res.json(content);
  } catch (error) {
    console.error('Error fetching education content:', error);
    res.status(500).json({ error: 'Failed to fetch education content' });
  }
};

// Get single education content item
export const getEducationContentById: RequestHandler = async (req, res) => {
  try {
    const { id } = req.params;

    const content = await db
      .select()
      .from(educationContent)
      .where(eq(educationContent.id, id))
      .limit(1);

    if (!content.length) {
      return res.status(404).json({ error: 'Education content not found' });
    }

    const item = content[0];

    // Check if patient can access unpublished content
    if (!item.isPublished && req.user.role === 'patient') {
      return res.status(404).json({ error: 'Education content not found' });
    }

    // Increment view count
    await db
      .update(educationContent)
      .set({
        viewCount: (item.viewCount || 0) + 1,
        updatedAt: new Date()
      })
      .where(eq(educationContent.id, id));

    res.json(item);
  } catch (error) {
    console.error('Error fetching education content:', error);
    res.status(500).json({ error: 'Failed to fetch education content' });
  }
};

// Create education content (providers only)
export const createEducationContent: RequestHandler = async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ error: 'Only providers can create education content' });
    }

    const validatedData = createEducationContentSchema.parse(req.body);

    const [newContent] = await db
      .insert(educationContent)
      .values({
        ...validatedData,
        createdBy: req.user.providerId,
      })
      .returning();

    // Invalidate education cache
    invalidateCache('/api/education');

    res.status(201).json(newContent);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Error creating education content:', error);
    res.status(500).json({ error: 'Failed to create education content' });
  }
};

// Update education content (providers only)
export const updateEducationContent: RequestHandler = async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ error: 'Only providers can update education content' });
    }

    const { id } = req.params;
    const validatedData = updateEducationContentSchema.parse(req.body);

    const [updatedContent] = await db
      .update(educationContent)
      .set({
        ...validatedData,
        updatedAt: new Date()
      })
      .where(eq(educationContent.id, id))
      .returning();

    if (!updatedContent) {
      return res.status(404).json({ error: 'Education content not found' });
    }

    // Invalidate education cache
    invalidateCache('/api/education');

    res.json(updatedContent);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Error updating education content:', error);
    res.status(500).json({ error: 'Failed to update education content' });
  }
};

// Delete education content (providers only)
export const deleteEducationContent: RequestHandler = async (req, res) => {
  try {
    if (req.user.role !== 'provider') {
      return res.status(403).json({ error: 'Only providers can delete education content' });
    }

    const { id } = req.params;

    const [deletedContent] = await db
      .delete(educationContent)
      .where(eq(educationContent.id, id))
      .returning();

    if (!deletedContent) {
      return res.status(404).json({ error: 'Education content not found' });
    }

    // Invalidate education cache
    invalidateCache('/api/education');

    res.json({ message: 'Education content deleted successfully' });
  } catch (error) {
    console.error('Error deleting education content:', error);
    res.status(500).json({ error: 'Failed to delete education content' });
  }
};

// Track patient progress
export const trackPatientProgress: RequestHandler = async (req, res) => {
  try {
    if (req.user.role !== 'patient') {
      return res.status(403).json({ error: 'Only patients can track progress' });
    }

    const validatedData = trackProgressSchema.parse(req.body);

    const [progress] = await db
      .insert(patientProgress)
      .values({
        patientId: req.user.patientId,
        ...validatedData,
      })
      .returning();

    res.status(201).json(progress);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.errors });
    }
    console.error('Error tracking progress:', error);
    res.status(500).json({ error: 'Failed to track progress' });
  }
};

// Get patient progress
export const getPatientProgress: RequestHandler = async (req, res) => {
  try {
    if (req.user.role !== 'patient') {
      return res.status(403).json({ error: 'Only patients can view their progress' });
    }

    const progress = await db
      .select()
      .from(patientProgress)
      .where(eq(patientProgress.patientId, req.user.patientId))
      .orderBy(desc(patientProgress.createdAt));

    res.json(progress);
  } catch (error) {
    console.error('Error fetching patient progress:', error);
    res.status(500).json({ error: 'Failed to fetch progress' });
  }
};
