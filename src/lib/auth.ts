import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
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
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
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

  tablesInitialized = true;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string | null;
  image: string | null;
  provider: string;
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
  },
  secret:
    process.env.NEXTAUTH_SECRET ||
    process.env.GEMINI_API_KEY ||
    'careerpilot-ai-fallback-secret',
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
          `SELECT id, name, email, password_hash, image, provider FROM users WHERE email = $1`,
          [email]
        );

        const user = res.rows[0];
        if (!user || !user.password_hash) {
          throw new Error('Invalid email or password.');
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
        await pool.query(
          `INSERT INTO users (name, email, image, provider)
           VALUES ($1, $2, $3, 'google')
           ON CONFLICT (email) DO UPDATE SET
             name = COALESCE(EXCLUDED.name, users.name),
             image = COALESCE(EXCLUDED.image, users.image)`,
          [user.name || 'Google User', normalizedEmail, user.image || null]
        );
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
