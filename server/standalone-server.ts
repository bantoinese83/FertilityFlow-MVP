import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.get('/api/ping', (req, res) => {
  res.json({ message: 'ping pong' });
});

app.get('/api/demo', (req, res) => {
  res.json({ message: 'Hello from Express server' });
});

// Auth routes (mock for development)
app.post('/api/auth/login', (req, res) => {
  res.json({
    success: true,
    data: {
      token: 'mock-jwt-token',
      user: {
        id: '1',
        email: req.body.email || 'user@example.com',
        firstName: 'Test',
        lastName: 'User',
        role: 'patient' as const,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    },
  });
});

app.post('/api/auth/register', (req, res) => {
  res.json({
    success: true,
    data: {
      token: 'mock-jwt-token',
      user: {
        id: '1',
        email: req.body.email || 'user@example.com',
        firstName: req.body.firstName || 'Test',
        lastName: req.body.lastName || 'User',
        role: req.body.role || 'patient' as const,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    },
  });
});

// Protected routes (mock)
app.get('/api/auth/profile', (req, res) => {
  res.json({
    success: true,
    data: {
      id: '1',
      email: 'user@example.com',
      firstName: 'Test',
      lastName: 'User',
      role: 'patient' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  });
});

// Dashboard routes (mock)
app.get('/api/dashboard/patient', (req, res) => {
  res.json({
    success: true,
    data: {
      upcomingAppointments: [],
      todayMedications: [],
      recentMessages: [],
      currentProtocol: null,
    },
  });
});

app.get('/api/dashboard/provider', (req, res) => {
  res.json({
    success: true,
    data: {
      todayAppointments: [],
      activePatients: [],
      unreadMessages: [],
      recentActivity: [],
    },
  });
});

// Start server
app.listen(port, () => {
  console.log(`🚀 Standalone Express server running on port ${port}`);
  console.log(`🔧 API: http://localhost:${port}/api`);
  console.log(`📧 Email service: Not configured (development mode)`);
  console.log(`📱 SMS service: Not configured (development mode)`);
});
