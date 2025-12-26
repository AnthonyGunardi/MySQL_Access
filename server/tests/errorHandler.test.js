const errorHandler = require('../middlewares/errorHandler');
const logger = require('../utils/logger');

// Mock logger
jest.mock('../utils/logger', () => ({
    error: jest.fn(),
}));

describe('Error Handler Middleware', () => {
    let req, res, next;

    beforeEach(() => {
        req = { method: 'GET', originalUrl: '/test' };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn(),
        };
        next = jest.fn();
        jest.clearAllMocks();
    });

    it('should handle error with status code and message', () => {
        const error = new Error('Test error');
        error.statusCode = 400;

        errorHandler(error, req, res, next);

        expect(logger.error).toHaveBeenCalledWith('Test error', expect.any(Object));
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
            success: false,
            error: 'Test error',
        }));
    });

    it('should default to 500 and Internal Server Error', () => {
        const error = new Error();

        errorHandler(error, req, res, next);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
            success: false,
            error: 'Internal Server Error',
        }));
    });

    it('should include stack trace in development', () => {
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'development';
        const error = new Error('Stack error');

        errorHandler(error, req, res, next);

        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
            stack: expect.any(String),
        }));

        process.env.NODE_ENV = originalEnv;
    });

    it('should not include stack trace in production', () => {
        const originalEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';
        const error = new Error('Stack error');

        errorHandler(error, req, res, next);

        expect(res.json).toHaveBeenCalledWith(expect.not.objectContaining({
            stack: expect.any(String),
        }));

        process.env.NODE_ENV = originalEnv;
    });
});
