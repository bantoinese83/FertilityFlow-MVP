import { RequestHandler } from 'express';
import { z } from 'zod';
import { db } from '../db/config';
import { messages, users, patients, providers } from '../db/schema';
import { eq, and, desc, or } from 'drizzle-orm';
import { logAuditEvent, getClientInfo, AUDIT_ACTIONS, AUDIT_RESOURCES } from '../lib/audit';
import { ApiResponse, Message, PaginatedResponse } from '@shared/api';

const sendMessageSchema = z.object({
  recipientId: z.string().uuid('Invalid recipient ID'),
  content: z.string().min(1, 'Message content is required').max(2000, 'Message too long'),
});

const getMessagesSchema = z.object({
  page: z.string().optional().default('1'),
  limit: z.string().optional().default('20'),
  conversationWith: z.string().uuid().optional(),
});

export const sendMessage: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const { recipientId, content } = sendMessageSchema.parse(req.body);
    const clientInfo = getClientInfo(req);

    // Verify recipient exists and is accessible
    const recipient = await db.select().from(users).where(eq(users.id, recipientId)).limit(1);
    if (recipient.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Recipient not found',
      } as ApiResponse);
    }

    // Check if sender and recipient can communicate
    // Patients can only message their assigned provider and vice versa
    if (req.user?.role === 'patient') {
      const patient = await db
        .select()
        .from(patients)
        .where(eq(patients.userId, userId))
        .limit(1);
      
      if (patient.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Patient record not found',
        } as ApiResponse);
      }

      // Check if recipient is the patient's provider
      if (recipient[0].role === 'provider') {
        const provider = await db
          .select()
          .from(providers)
          .where(eq(providers.userId, recipientId))
          .limit(1);
        
        if (provider.length === 0 || provider[0].id !== patient[0].providerId) {
          return res.status(403).json({
            success: false,
            error: 'You can only message your assigned provider',
          } as ApiResponse);
        }
      }
    } else if (req.user?.role === 'provider') {
      const provider = await db
        .select()
        .from(providers)
        .where(eq(providers.userId, userId))
        .limit(1);
      
      if (provider.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Provider record not found',
        } as ApiResponse);
      }

      // Check if recipient is one of the provider's patients
      if (recipient[0].role === 'patient') {
        const patient = await db
          .select()
          .from(patients)
          .where(
            and(
              eq(patients.userId, recipientId),
              eq(patients.providerId, provider[0].id)
            )
          )
          .limit(1);
        
        if (patient.length === 0) {
          return res.status(403).json({
            success: false,
            error: 'You can only message your assigned patients',
          } as ApiResponse);
        }
      }
    }

    // Create message
    const newMessage = await db.insert(messages).values({
      senderId: userId,
      recipientId,
      content,
    }).returning();

    // Log message sent
    await logAuditEvent({
      userId,
      action: AUDIT_ACTIONS.MESSAGE_SENT,
      resource: AUDIT_RESOURCES.MESSAGE,
      resourceId: newMessage[0].id,
      details: { recipientId, contentLength: content.length },
      ...clientInfo,
    });

    res.status(201).json({
      success: true,
      data: {
        id: newMessage[0].id,
        senderId: newMessage[0].senderId,
        recipientId: newMessage[0].recipientId,
        content: newMessage[0].content,
        isRead: newMessage[0].isRead,
        readAt: newMessage[0].readAt?.toISOString(),
        createdAt: newMessage[0].createdAt?.toISOString() || new Date().toISOString(),
        updatedAt: newMessage[0].updatedAt?.toISOString() || new Date().toISOString(),
      },
      message: 'Message sent successfully',
    } as ApiResponse<Message>);
  } catch (error) {
    console.error('Send message error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        message: error.errors.map(e => e.message).join(', '),
      } as ApiResponse);
    }
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const getMessages: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const { page, limit, conversationWith } = getMessagesSchema.parse(req.query);
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    let whereCondition;
    if (conversationWith) {
      // Get conversation between two specific users
      whereCondition = or(
        and(eq(messages.senderId, userId), eq(messages.recipientId, conversationWith)),
        and(eq(messages.senderId, conversationWith), eq(messages.recipientId, userId))
      );
    } else {
      // Get all messages for the user
      whereCondition = or(
        eq(messages.senderId, userId),
        eq(messages.recipientId, userId)
      );
    }

    // Get messages with sender and recipient info
    const messagesData = await db
      .select({
        id: messages.id,
        senderId: messages.senderId,
        recipientId: messages.recipientId,
        content: messages.content,
        isRead: messages.isRead,
        readAt: messages.readAt,
        createdAt: messages.createdAt,
        updatedAt: messages.updatedAt,
        sender: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          role: users.role,
        }
      })
      .from(messages)
      .leftJoin(users, eq(messages.senderId, users.id))
      .where(whereCondition)
      .orderBy(desc(messages.createdAt))
      .limit(limitNum)
      .offset(offset);

    // Get total count
    const totalCount = await db
      .select({ count: messages.id })
      .from(messages)
      .where(whereCondition);

    const total = totalCount.length;
    const totalPages = Math.ceil(total / limitNum);

    const response: PaginatedResponse<Message> = {
      success: true,
      data: messagesData.map(msg => ({
        ...msg,
        readAt: msg.readAt?.toISOString(),
        createdAt: msg.createdAt.toISOString(),
        updatedAt: msg.updatedAt.toISOString(),
        sender: msg.sender ? {
          ...msg.sender,
          createdAt: msg.sender.createdAt.toISOString(),
          updatedAt: msg.sender.updatedAt.toISOString(),
        } : undefined,
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
      },
    };

    res.json(response);
  } catch (error) {
    console.error('Get messages error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        message: error.errors.map(e => e.message).join(', '),
      } as ApiResponse);
    }
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const markAsRead: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    const { messageId } = req.params;
    const clientInfo = getClientInfo(req);

    // Verify message exists and user is the recipient
    const message = await db
      .select()
      .from(messages)
      .where(
        and(
          eq(messages.id, messageId),
          eq(messages.recipientId, userId)
        )
      )
      .limit(1);

    if (message.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Message not found',
      } as ApiResponse);
    }

    // Mark as read
    await db
      .update(messages)
      .set({
        isRead: true,
        readAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(messages.id, messageId));

    // Log message read
    await logAuditEvent({
      userId,
      action: AUDIT_ACTIONS.MESSAGE_READ,
      resource: AUDIT_RESOURCES.MESSAGE,
      resourceId: messageId,
      ...clientInfo,
    });

    res.json({
      success: true,
      message: 'Message marked as read',
    } as ApiResponse);
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};

export const getConversations: RequestHandler = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      } as ApiResponse);
    }

    // Get unique conversation partners
    const conversations = await db
      .select({
        userId: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        role: users.role,
        lastMessage: {
          id: messages.id,
          content: messages.content,
          createdAt: messages.createdAt,
          isRead: messages.isRead,
        }
      })
      .from(messages)
      .leftJoin(users, or(
        and(eq(messages.senderId, users.id), eq(messages.recipientId, userId)),
        and(eq(messages.recipientId, users.id), eq(messages.senderId, userId))
      ))
      .where(
        or(
          eq(messages.senderId, userId),
          eq(messages.recipientId, userId)
        )
      )
      .orderBy(desc(messages.createdAt));

    // Group by user and get the latest message
    const conversationMap = new Map();
    conversations.forEach(conv => {
      if (!conversationMap.has(conv.userId)) {
        conversationMap.set(conv.userId, {
          user: {
            id: conv.userId,
            email: conv.email,
            firstName: conv.firstName,
            lastName: conv.lastName,
            role: conv.role,
          },
          lastMessage: conv.lastMessage,
        });
      }
    });

    const conversationList = Array.from(conversationMap.values());

    res.json({
      success: true,
      data: conversationList.map(conv => ({
        ...conv,
        lastMessage: conv.lastMessage ? {
          ...conv.lastMessage,
          createdAt: conv.lastMessage.createdAt.toISOString(),
        } : null,
      })),
    } as ApiResponse);
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    } as ApiResponse);
  }
};
