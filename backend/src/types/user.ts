export interface User {
  id: number;
  name: string;
  email: string;
  created_at: Date;
  updated_at: Date;
}

export interface UserWithPassword extends User {
  auth_id: string;
  password_hash: string;
}

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
}

export interface AuthenticatedUser {
  id: number;
  auth_id: string;
}
