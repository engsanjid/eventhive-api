import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { pool } from '../../config/db';
import { env } from '../../config/env';
import { UserRole } from '../../types/express';
import { AppError } from '../../utils/app-error';
import { LoginInput, SignupInput } from './auth.schema';

const SALT_ROUNDS = 10;

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export const registerUser = async (input: SignupInput): Promise<PublicUser> => {
  const normalizedEmail = input.email.toLowerCase();
  const existing = await pool.query<{ id: number }>(
    'SELECT id FROM users WHERE LOWER(email) = LOWER($1)',
    [normalizedEmail]
  );
  if (existing.rows.length > 0) {
    throw new AppError(409, 'Email already registered');
  }

  const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS);
  const inserted = await pool.query<PublicUser>(
    `INSERT INTO users (name, email, password, role, created_at, updated_at)
     VALUES ($1, $2, $3, $4, NOW(), NOW())
     RETURNING id, name, email, role, created_at, updated_at`,
    [input.name, normalizedEmail, hashedPassword, input.role]
  );
  return inserted.rows[0];
};

export const loginUser = async (
  input: LoginInput
): Promise<{
  token: string;
  user: { id: number; name: string; email: string; role: UserRole };
}> => {
  const normalizedEmail = input.email.toLowerCase();
  const result = await pool.query<{
    id: number;
    name: string;
    email: string;
    password: string;
    role: UserRole;
  }>(
    `SELECT id, name, email, password, role
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [normalizedEmail]
  );
  const user = result.rows[0];
  if (!user) throw new AppError(401, 'Invalid email or password');

  const passwordMatches = await bcrypt.compare(input.password, user.password);
  if (!passwordMatches) throw new AppError(401, 'Invalid email or password');

  const signOptions: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  const token = jwt.sign(
    { id: user.id, role: user.role },
    env.jwtSecret,
    signOptions
  );
  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};
