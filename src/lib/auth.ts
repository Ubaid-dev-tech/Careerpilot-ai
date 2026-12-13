import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { getPool } from '@/lib/db';

let tablesInitialized = false;

export async function ensureAuthTables(): Promise<void> {
  if (tablesInitialized) return;
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash TEXT,
      image TEXT,
      provider VARCHAR(50) NOT NULL DEFAULT 'credentials',
      is_verified BOOLEAN DEFAULT false,
      verification_code VARCHAR(10),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false;
  `);
  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_code VARCHAR(10);
  `);
  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(20) DEFAULT 'en';
  `);
  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS target_sector VARCHAR(120) DEFAULT '';
  `);
  await pool.query(`
    UPDATE users SET is_verified = true WHERE provider = 'google' AND (is_verified IS NULL OR is_verified = false);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_reports (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_email VARCHAR(255) NOT NULL REFERENCES users(email) ON DELETE CASCADE,
      cv_filename VARCHAR(255) NOT NULL,
      ats_score INTEGER NOT NULL,
      analysis_json JSONB NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_user_reports_email_created
    ON user_reports (user_email, created_at DESC);
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS ai_feedback (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_email VARCHAR(255),
      cv_filename VARCHAR(255) NOT NULL,
      ats_score INTEGER NOT NULL,
      was_correct BOOLEAN NOT NULL,
      comment TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_ai_feedback_created
    ON ai_feedback (created_at DESC);
  `);

  tablesInitialized = true;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string | null;
  image: string | null;
  provider: string;
  is_verified: boolean;
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/',
    error: '/',
  },
  secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET,
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
    CredentialsProvider({
      name: 'Email and Password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password;

        if (!email || !password) {
          throw new Error('Email and password are required.');
        }

        await ensureAuthTables();
        const pool = getPool();
        const res = await pool.query<UserRow>(
          `SELECT id, name, email, password_hash, image, provider, is_verified
           FROM users WHERE email = $1`,
          [email]
        );

        const user = res.rows[0];
        if (!user || !user.password_hash) {
          throw new Error('Invalid email or password.');
        }

        if (!user.is_verified) {
          throw new Error(
            'Please verify your email address first using the 6-digit code sent to your inbox.'
          );
        }

        const isValid = await bcrypt.compare(password, user.password_hash);
        if (!isValid) {
          throw new Error('Invalid email or password.');
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google' && user.email) {
        await ensureAuthTables();
        const pool = getPool();
        const normalizedEmail = user.email.trim().toLowerCase();

        const cookieStore = await cookies();
        const authMode =
          cookieStore.get('auth_mode')?.value ||
          cookieStore.get('cp_auth_mode')?.value ||
          'signin';

        const existingRes = await pool.query<{ id: string }>(
          `SELECT id FROM users WHERE email = $1`,
          [normalizedEmail]
        );

        if (authMode === 'signin' && existingRes.rows.length === 0) {
          return '/?authError=NotRegistered';
        }

        if (existingRes.rows.length === 0) {
          await pool.query(
            `INSERT INTO users (name, email, image, provider, is_verified)
             VALUES ($1, $2, $3, 'google', true)`,
            [user.name || 'Google User', normalizedEmail, user.image || null]
          );
        } else {
          await pool.query(
            `UPDATE users
             SET name = COALESCE($1, name),
                 image = COALESCE($2, image),
                 is_verified = true
             WHERE email = $3`,
            [user.name || null, user.image || null, normalizedEmail]
          );
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.picture = user.image;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.email = token.email as string;
        session.user.name = (token.name as string) || session.user.name;
        session.user.image = (token.picture as string) || session.user.image;
      }
      return session;
    },
  },
};
