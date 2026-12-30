module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/test/**/*.test.jsx'],
  setupFilesAfterEnv: ['<rootDir>/test/setup.cjs'],
  transform: { '^.+\\.[jt]sx?$': ['babel-jest', { configFile: './babel.test.cjs' }] },
  moduleNameMapper: { '\\.css$': '<rootDir>/test/style.cjs' },
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/types/**', '!src/main.tsx'],
  coverageProvider: 'v8',
  coverageReporters: ['text', 'lcov'],
};
