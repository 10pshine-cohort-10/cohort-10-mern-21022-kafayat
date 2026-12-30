# Frontend tests

Run `npm ci`, `npm test`, and `npm run test:coverage` from frontend. No backend or database is required. The fetch mock rejects unexpected network calls. Jest uses jsdom and Babel; the production TypeScript build remains the type check. The test-only Babel plugin substitutes an empty Vite environment, exercising the default API URL. LCOV is generated at `coverage/lcov.info`.

Tests exercise real application routing, providers and API wrappers with mocked HTTP responses. The rich-text widget is mocked in application tests and its toolbar adapter is tested separately; actual ProseMirror editing, browser cookie behavior, layout and cross-tab behavior require browser tests. Coverage excludes type-only files and the browser bootstrap. Dependency overrides cross major versions and require regression verification. Run `npm run build`, `npm run lint` and `npm audit` separately.
