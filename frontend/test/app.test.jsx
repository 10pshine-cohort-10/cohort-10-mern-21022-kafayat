
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../src/App';
// Replace only the editor widget; exercise real routing, providers and API wrappers.
jest.mock('../src/components/RichTextEditor', () => ({ __esModule: true, default: ({content,onChange,disabled,invalid}) => <textarea aria-label="Note content" aria-invalid={invalid} disabled={disabled} value={content} onChange={e => onChange(e.target.value)} /> }));
const user = { id:1, auth_id:'account-a', name:'Test User', email:'test@example.com' };
const note = {id:1,revision:1,title:'Existing',content:'<p>Body</p>',created_at:'2026-01-01',updated_at:'2026-01-01'};
const response = (data,status=200) => ({ok:status<400,status,json:async()=>data});
const ok = data => response({success:true,data});
const fail = (message,status) => response({success:false,message},status);
const page = data => response({success:true,data,pagination:{page:1,limit:50,hasMore:false}});
function start(path, handler) { window.history.replaceState({},'',path); fetch.mockImplementation(async (url,options) => handler(url.split('/api')[1],options)); return render(<App/>); }
function change(label,value) { fireEvent.change(screen.getByLabelText(label),{target:{value}}); }
function click(name) { fireEvent.click(screen.getByRole('button',{name})); }
function signedIn(path, handler = () => {throw Error('Unexpected request');}, items=[]) {
  return start(path,(url,options)=> url==='/auth/me'?ok(user):url.startsWith('/notes?')?page(items):handler(url,options));
}
test('redirects anonymous protected route to login', async()=>{
  start('/dashboard',()=>fail('Unauthorized',401)); expect(await screen.findByRole('heading',{name:'Welcome back'})).toBeInTheDocument();
});
test('restores session and displays empty dashboard',async()=>{
  signedIn('/'); expect(await screen.findByText('No notes yet')).toBeInTheDocument(); expect(screen.getByText('Welcome, Test User.')).toBeInTheDocument();
});
test('retries failed session restoration',async()=>{
  let attempts=0; start('/',url=>url==='/auth/me'?(++attempts===1?fail('Unavailable',503):ok(user)):page([]));
  expect(await screen.findByRole('alert')).toHaveTextContent('Unavailable'); click('Retry'); expect(await screen.findByText('No notes yet')).toBeInTheDocument();
});
test('logs in and logs out',async()=>{
  start('/login',url=>url==='/auth/me'?fail('Unauthorized',401):url==='/auth/login'?ok(user):url==='/auth/logout'?ok(null):page([]));
  await screen.findByText('Welcome back'); change('Email address','test@example.com'); change('Password','Password1!'); click('Log in');
  await screen.findByText('No notes yet'); click('Logout'); expect(await screen.findByText('Welcome back')).toBeInTheDocument();
});
test('shows login failure',async()=>{
  start('/login',url=>url==='/auth/me'?fail('Unauthorized',401):fail('Invalid credentials',401));
  await screen.findByText('Welcome back'); change('Email address','test@example.com'); change('Password','wrong'); click('Log in'); expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
});
test('validates signup and submits valid form',async()=>{
  start('/signup',url=>url==='/auth/me'?fail('Unauthorized',401):ok(null)); await screen.findByText('Create account'); click('Sign up'); expect(screen.getByRole('alert')).toHaveTextContent('Please enter a valid name');
  change('Full name','Test User'); change('Email address','test@example.com'); change('Password','Password1!'); change('Confirm password','different'); click('Sign up'); expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match');
  change('Confirm password','Password1!'); click('Sign up'); expect(await screen.findByText('Welcome back')).toBeInTheDocument();
});
test('renders note preview and deletes confirmed note',async()=>{
  jest.spyOn(window,'confirm').mockReturnValue(true); signedIn('/dashboard',()=>ok(null),[note]); await screen.findByText('Existing'); expect(screen.getByText('Body')).toBeInTheDocument(); click('Delete'); expect(await screen.findByText('No notes yet')).toBeInTheDocument();
});
test('does not delete when confirmation cancelled',async()=>{
  jest.spyOn(window,'confirm').mockReturnValue(false); signedIn('/dashboard',undefined,[note]); await screen.findByText('Existing'); click('Delete'); expect(screen.getByText('Existing')).toBeInTheDocument(); expect(fetch).toHaveBeenCalledTimes(2);
});
test('validates and creates note',async()=>{
  signedIn('/notes/new',()=>ok({...note,title:'New'})); await screen.findByText('Create Note'); click('Save Note'); expect(screen.getByText('Please enter a note title.')).toBeInTheDocument(); expect(screen.getByText('Please enter some note content.')).toBeInTheDocument();
  change('Title','New'); change('Note content','<p>Body</p>'); click('Save Note'); expect(await screen.findByText('New')).toBeInTheDocument();
});
test('retries unresolved creation with same key',async()=>{
  const keys=[]; signedIn('/notes/new',(url,options)=>{keys.push(options.headers.get('Idempotency-Key')); return keys.length===1?fail('Unavailable',503):ok({...note,title:'Recovered'});});
  await screen.findByText('Create Note'); change('Title','Recovered'); change('Note content','Body'); click('Save Note'); await screen.findByText('Unavailable'); expect(screen.getByLabelText('Title')).toBeDisabled(); click('Retry original save'); await screen.findByText('Recovered'); expect(keys).toHaveLength(2); expect(keys[0]).toBeTruthy(); expect(keys[0]).toBe(keys[1]);
});
test('preserves original revision after conflict and remount',async()=>{
  let revision=1; const sent=[]; const handler=(url,options)=>{if(options.method==='PUT'){sent.push(JSON.parse(options.body).revision);return fail('Revision conflict',409);} return ok({...note,revision});};
  const view=signedIn('/notes/1/edit',handler,[note]); await screen.findByText('Edit Note'); change('Title','Unsaved'); click('Save Changes'); await screen.findByText('Revision conflict'); view.unmount(); revision=2;
  signedIn('/notes/1/edit',handler,[note]); await screen.findByText('Recovered unsaved draft.'); expect(screen.getByLabelText('Title')).toHaveValue('Unsaved'); expect(screen.getByText(/older revision/)).toBeInTheDocument(); click('Save Changes'); await screen.findByText('Revision conflict'); expect(sent).toEqual([1,1]);
  jest.spyOn(window,'confirm').mockReturnValue(true); click('Discard draft and return'); expect(await screen.findByText('Existing')).toBeInTheDocument();
});
test('expires session on account mismatch',async()=>{
  start('/dashboard',url=>url==='/auth/me'?ok(user):fail('The active account has changed.',409)); expect(await screen.findByText('Welcome back')).toBeInTheDocument();
});
test('retries notes load',async()=>{
  let attempts=0;
  start('/dashboard',url=>url==='/auth/me'?ok(user):++attempts===1?fail('Unavailable',503):page([]));
  expect(await screen.findByText('Unavailable')).toBeInTheDocument();
  click('Retry loading');
  expect(await screen.findByText('No notes yet')).toBeInTheDocument();
});
test('renders unknown route',async()=>{ start('/missing',()=>fail('Unauthorized',401)); expect(await screen.findByText('404 - Page Not Found')).toBeInTheDocument(); });
