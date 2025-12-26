const path = require('path');

// Explicit Mocks
const mockExistsSync = jest.fn();
const mockMkdirSync = jest.fn();
jest.mock('fs', () => ({
  existsSync: mockExistsSync,
  mkdirSync: mockMkdirSync,
}));

jest.mock('winston', () => {
  return {
    createLogger: jest.fn(() => ({
      info: jest.fn(),
      error: jest.fn(),
      add: jest.fn(),
    })),
    format: {
      combine: jest.fn(),
      timestamp: jest.fn(),
      errors: jest.fn(),
      json: jest.fn(),
      colorize: jest.fn(),
      printf: jest.fn(),
    },
    transports: {
      Console: jest.fn(),
    },
  };
});
jest.mock('winston-daily-rotate-file', () => jest.fn());

describe('Logger Utility', () => {
  // Determine expected path logic matches logger.js
  // logger.js is in /utils. .. goes to /server. logs goes to /server/logs
  // test.js is in /tests. .. goes to /server. logs goes to /server/logs
  // So logic is consistent.
  const expectedLogDir = path.join(__dirname, '..', 'logs');

  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  it('should create logs directory if not exists', () => {
    mockExistsSync.mockReturnValue(false); // Does not exist

    // Re-require to trigger execution
    require('../utils/logger');

    expect(mockExistsSync).toHaveBeenCalledWith(expectedLogDir);
    expect(mockMkdirSync).toHaveBeenCalledWith(expectedLogDir, { recursive: true });
  });

  it('should NOT create logs directory if exists', () => {
    mockExistsSync.mockReturnValue(true); // Exists

    require('../utils/logger');

    expect(mockExistsSync).toHaveBeenCalledWith(expectedLogDir);
    expect(mockMkdirSync).not.toHaveBeenCalled();
  });
});
