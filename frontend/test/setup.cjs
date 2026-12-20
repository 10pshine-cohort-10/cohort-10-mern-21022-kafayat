const { TextEncoder, TextDecoder } = require('node:util');
const { randomUUID } = require('node:crypto');
Object.assign(globalThis, { TextEncoder, TextDecoder });
if (!globalThis.crypto.randomUUID) Object.defineProperty(globalThis.crypto, 'randomUUID', { value: randomUUID });
require('@testing-library/jest-dom');
beforeEach(() => {
  globalThis.fetch = jest.fn().mockRejectedValue(new Error('Unexpected network request'));
  localStorage.clear();
});
afterEach(() => jest.restoreAllMocks());
