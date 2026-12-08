import type { UserRole } from './api.models';

export type { UserRole };

export interface RegisterDto {
  fullname: string;
  email: string;
  password: string;
  username: string;
  role: UserRole;
}

export interface LoginDto {
  identifier: string;
  password: string;
}

export interface LoginResponseDto {
  message?: string | null;
  token?: string | null;
  expiresAt: string;
  userId: string;
  fullname?: string | null;
  role?: UserRole | string | null;
}

export interface ResponseResult<T> {
  data: T | null;
  message: string | null;
  /** bool on the wire: true for success, false for failure. */
  status: boolean;
}

export interface SessionUser {
  userId: string;
  email: string | null;
  fullname: string | null;
  role: UserRole | string | null;
  expiresAt: string | null;
}
