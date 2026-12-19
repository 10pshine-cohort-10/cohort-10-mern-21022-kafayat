import { expect } from 'chai';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { require, email, password } from './setup.mjs';
const app=require('../dist/app').default;
const api=request(app);
const input={title:'HTTP note',content:'<p>Body</p>'};
let a,b;
async function account() { const address=email(); await api.post('/api/auth/signup').send({name:'HTTP User',email:address,password}).expect(201); const r=await api.post('/api/auth/login').send({email:address,password}).expect(200); expect(r.body.data).not.to.have.property('password_hash'); expect(r.headers['set-cookie'][0]).to.include('HttpOnly'); return {cookie:r.headers['set-cookie'][0].split(';')[0],id:r.body.data.auth_id}; }
function bound(req,user=a) { return req.set('Cookie',user.cookie).set('X-Expected-Account',user.id); }
function create(user=a,key=randomUUID(),body=input) { return bound(api.post('/api/notes'),user).set('Idempotency-Key',key).send(body); }
describe('HTTP controllers and middleware', function () {
 before(async()=>{a=await account();b=await account();});
 it('returns root and handles unknown routes',async()=>{await api.get('/').expect(200);await api.get('/missing').expect(404);});
 it('returns current profile',async()=>{const r=await bound(api.get('/api/auth/me')).expect(200);expect(r.body.data.auth_id).to.equal(a.id);});
 it('rejects invalid signup and login',async()=>{await api.post('/api/auth/signup').send({}).expect(400);await api.post('/api/auth/login').send({email:email(),password}).expect(401);});
 it('rejects anonymous and malformed session',async()=>{await api.get('/api/notes').expect(401);await api.get('/api/notes').set('Cookie','access_token=invalid').expect(401);});
 it('rejects missing and mismatched expected account',async()=>{await api.get('/api/notes').set('Cookie',a.cookie).expect(400);await bound(api.get('/api/notes'),{...a,id:b.id}).expect(409);});
 it('rejects foreign origin and malformed JSON',async()=>{await api.post('/api/auth/signup').set('Origin','https://invalid.example').send({}).expect(403);await api.post('/api/auth/signup').set('Content-Type','application/json').send('{').expect(400);});
 it('rejects invalid note payload and missing key',async()=>{await create(a,randomUUID(),{...input,title:'\u0000'}).expect(400);await bound(api.post('/api/notes')).send(input).expect(400);});
 it('creates, reads, updates and deletes with ownership checks',async()=>{const r=await create().expect(201);const n=r.body.data,path=`/api/notes/${n.id}`;expect(n.revision).to.equal(1);await bound(api.get(path),b).expect(404);await bound(api.put(path),b).send({...input,revision:1}).expect(404);await bound(api.delete(path),b).expect(404);await bound(api.get(path)).expect(200);const updated=await bound(api.put(path)).send({...input,revision:1}).expect(200);expect(updated.body.data.revision).to.equal(2);await bound(api.put(path)).send({...input,revision:1}).expect(409);await bound(api.delete(path)).expect(200);await bound(api.get(path)).expect(404);});
 it('validates pagination and note IDs',async()=>{for(const query of ['page=0','limit=51','limit=1&limit=2','unknown=1']) await bound(api.get(`/api/notes?${query}`)).expect(400);await bound(api.get('/api/notes/0')).expect(400);const r=await bound(api.get('/api/notes')).expect(200);expect(r.body.pagination).to.include({page:1,limit:20});});
 it('replays creation and rejects changed payload',async()=>{const key=randomUUID();const first=await create(a,key).expect(201);const replay=await create(a,key).expect(201);expect(replay.body.data.id).to.equal(first.body.data.id);await create(a,key,{...input,title:'Changed'}).expect(409);});
 it('clears session cookie only for matching account',async()=>{await bound(api.post('/api/auth/logout'),{...a,id:b.id}).expect(409);const r=await bound(api.post('/api/auth/logout')).expect(200);expect(r.headers['set-cookie'][0]).to.include('access_token=;');});
});
