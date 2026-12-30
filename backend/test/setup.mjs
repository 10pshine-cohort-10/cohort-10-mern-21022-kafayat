import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { expect } from 'chai';
export const require = createRequire(import.meta.url);
if (process.env.NODE_ENV !== 'test' || process.env.DB_NAME !== 'internship_notes_app_test') throw new Error('Refusing to run outside the dedicated test database');
export const pool = require('../dist/config/database').default;
const emails = [];
export const password = 'Testing@12345';
export function email() { const value = `automated-${randomUUID()}@example.com`; emails.push(value); return value; }
export async function fixture() { return require('../dist/repositories/user.repository').createUser({name:'Test User',email:email(),passwordHash:'fixture-only'}); }
export async function rejectsStatus(promise, status) { let error; try { await promise; } catch (e) { error=e; } expect(error).to.have.property('statusCode',status); }
let verified = false;
export const mochaHooks = {
 async beforeAll() { const {rows} = await pool.query('SELECT current_database() AS name'); expect(rows[0].name).to.equal('internship_notes_app_test'); verified=true; },
 async afterAll() { try { if (verified && emails.length) await pool.query('DELETE FROM public.users WHERE email = ANY($1::text[])',[emails]); } finally { await pool.end(); } }
};
