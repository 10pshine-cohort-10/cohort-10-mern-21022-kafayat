import { apiRequest, requireData, getErrorMessage } from '../src/api/client';
import * as auth from '../src/api/auth.api';
import * as notes from '../src/api/notes.api';
const reply = (data, status = 200) => ({ ok: status < 400, status, json: async () => data });
const note = { id: 1, revision: 2, title: 'Title', content: '<p>Body</p>', created_at: '2026-01-01', updated_at: '2026-01-02' };
const ok = data => reply({ success: true, data });
test('sets credentials, JSON and no-cache headers', async () => {
  fetch.mockResolvedValue(ok(1));
  expect(await apiRequest('/x', { method: 'POST', body: '{}' })).toEqual({ success: true, data: 1 });
  const [url, options] = fetch.mock.calls[0];
  expect(url).toBe('http://localhost:5000/api/x');
  expect(options).toMatchObject({ credentials: 'include', cache: 'no-store' });
  expect(options.headers.get('Content-Type')).toBe('application/json');
});
test('maps network failure', async () => { await expect(apiRequest('/x')).rejects.toMatchObject({ status: 0 }); });
test('preserves abort error', async () => {
  const controller = new AbortController(); controller.abort();
  const error = new Error('aborted'); fetch.mockRejectedValue(error);
  await expect(apiRequest('/x', { signal: controller.signal })).rejects.toBe(error);
});
test.each([null, {}, { success: 'yes' }])('rejects malformed envelope %p', async payload => {
  fetch.mockResolvedValue(reply(payload)); await expect(apiRequest('/x')).rejects.toMatchObject({ status: 502 });
});
test('rejects non-JSON response', async () => {
  fetch.mockResolvedValue({ ok: false, status: 503, json: async () => { throw Error(); } });
  await expect(apiRequest('/x')).rejects.toMatchObject({ status: 503 });
});
test('prioritizes field errors', async () => {
  fetch.mockResolvedValue(reply({ success: false, message: 'generic', errors: [{ message: 'field' }] }, 400));
  await expect(apiRequest('/x')).rejects.toMatchObject({ message: 'field', status: 400 });
});
test('requires data and handles unknown errors', () => {
  expect(() => requireData({ success: true })).toThrow('Missing server response data');
  expect(requireData({ data: false })).toBe(false);
  expect(getErrorMessage('x')).toBe('An unexpected error occurred.');
});
test('auth wrappers send expected requests', async () => {
  fetch.mockResolvedValue(ok({ id: 1 }));
  await auth.signup({ name: 'Test' }); expect(await auth.login({ email: 'test@example.com' })).toEqual({ id: 1 });
  await auth.getCurrentUser(); await auth.logout('account');
  expect(fetch.mock.calls.map(([url]) => url.split('/api')[1])).toEqual(['/auth/signup','/auth/login','/auth/me','/auth/logout']);
  expect(fetch.mock.calls[3][1].headers.get('X-Expected-Account')).toBe('account');
});
test('maps and deduplicates paginated notes', async () => {
  fetch.mockResolvedValueOnce(reply({ success: true, data: Array.from({length:50}, (_,i) => ({...note,id:i+1})), pagination:{page:1,limit:50,hasMore:true} }));
  fetch.mockResolvedValueOnce(reply({ success:true,data:[note],pagination:{page:2,limit:50,hasMore:false} }));
  const result = await notes.getNotes('account'); expect(result).toHaveLength(50); expect(result[0]).toMatchObject({id:'1',revision:2});
});
test('rejects inconsistent pagination', async () => {
  fetch.mockResolvedValue(ok([note])); await expect(notes.getNotes('account')).rejects.toMatchObject({status:502});
});
test('note CRUD sends account, key and revision', async () => {
  fetch.mockResolvedValue(ok(note));
  expect(await notes.createNote('account','Title','Body','key')).toMatchObject({id:'1',revision:2});
  await notes.updateNote('account','1','Title','Body',2); await notes.getNote('account','1'); await notes.deleteNote('account','1');
  expect(fetch.mock.calls[0][1].headers.get('Idempotency-Key')).toBe('key');
  expect(JSON.parse(fetch.mock.calls[1][1].body).revision).toBe(2);
  expect(fetch.mock.calls.every(([,o]) => o.headers.get('X-Expected-Account') === 'account')).toBe(true);
  expect(fetch.mock.calls[3][1].method).toBe('DELETE');
});
