import postgres from 'postgres';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const connectionString = 'postgresql://neondb_owner:npg_U3gfSyB6IOnr@ep-ancient-pine-aegjza6w-pooler.c-2.us-east-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require';
const JWT_SECRET = 'fertility-flow-production-jwt-secret-key-2024-super-secure';

console.log('🔍 Debugging authentication step by step...');

async function debugAuth() {
  try {
    const client = postgres(connectionString);
    console.log('✅ Database connection established');

    // Step 1: Find user
    console.log('\n1. Finding user...');
    const users = await client`SELECT id, email, password_hash, role, is_active FROM users WHERE email = 'patient@test.com'`;
    console.log('👤 User found:', users.length > 0);
    console.log('👤 User details:', users[0] || 'No user found');

    if (users.length === 0) {
      console.log('❌ No user found');
      await client.end();
      return;
    }

    const user = users[0];

    // Step 2: Test password
    console.log('\n2. Testing password...');
    const password = 'password123';
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    console.log('🔐 Password valid:', isValidPassword);

    if (!isValidPassword) {
      console.log('❌ Password validation failed');
      await client.end();
      return;
    }

    // Step 3: Generate JWT
    console.log('\n3. Generating JWT...');
    const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    console.log('🎫 Token generated successfully');
    console.log('🔑 Token preview:', token.substring(0, 50) + '...');

    // Step 4: Verify JWT
    console.log('\n4. Verifying JWT...');
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log('✅ JWT verification successful');
    console.log('🔍 Decoded token:', decoded);

    await client.end();
    console.log('\n🎉 All authentication steps successful!');
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

debugAuth();
