import express from 'express';
import cors from 'cors';
import postgres from 'postgres';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const app = express();
const port = 3003;

app.use(cors());
app.use(express.json());

const connectionString = 'postgresql://neondb_owner:npg_U3gfSyB6IOnr@ep-ancient-pine-aegjza6w-pooler.c-2.us-east-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require';
const JWT_SECRET = 'fertility-flow-production-jwt-secret-key-2024-super-secure';

let db;
try {
  const client = postgres(connectionString);
  db = { client };
  console.log('✅ Database connection established');
} catch (error) {
  console.error('❌ Database connection failed:', error);
  process.exit(1);
}

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('🔍 Login attempt for:', email);

    // Find user
    const users = await db.client`SELECT id, email, password_hash, role, is_active FROM users WHERE email = ${email}`;
    console.log('👤 Users found:', users.length);

    if (users.length === 0) {
      console.log('❌ User not found');
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    const user = users[0];
    console.log('👤 User:', { id: user.id, email: user.email, role: user.role });

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    console.log('🔐 Password validation result:', isValid);

    if (!isValid) {
      console.log('❌ Password validation failed');
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    // Generate JWT token
    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    console.log('🎫 JWT generated successfully');

    return res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: 'Test',
          lastName: 'User',
          role: user.role,
          isActive: user.is_active,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      },
    });
  } catch (error) {
    console.error('❌ Authentication error:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

app.get('/api/ping', (req, res) => {
  res.json({ message: 'test server' });
});

app.listen(port, () => {
  console.log(`🚀 Minimal test server running on port ${port}`);
  console.log('📋 Ready to test authentication');
});
