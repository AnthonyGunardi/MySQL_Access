const authenticateToken = require('../middlewares/authMiddleware');
const jwt = require('jsonwebtoken');

jest.mock('jsonwebtoken');

describe('Auth Middleware', () => {
    let req, res, next;

    beforeEach(() => {
        req = {
            headers: {},
            cookies: {}
        };
        res = {
            sendStatus: jest.fn()
        };
        next = jest.fn();
        jwt.verify.mockReset();
    });

    it('should return 401 if no token is provided', () => {
        authenticateToken(req, res, next);
        expect(res.sendStatus).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
    });

    it('should verify token from header', () => {
        req.headers['authorization'] = 'Bearer validtoken';
        const user = { id: 1, username: 'test' };
        jwt.verify.mockImplementation((token, secret, callback) => {
            callback(null, user);
        });

        authenticateToken(req, res, next);

        expect(jwt.verify).toHaveBeenCalledWith('validtoken', process.env.JWT_SECRET, expect.any(Function));
        expect(req.user).toEqual(user);
        expect(next).toHaveBeenCalled();
    });

    it('should verify token from cookie', () => {
        req.cookies.token = 'cookietoken';
        const user = { id: 2, username: 'cookieuser' };
        jwt.verify.mockImplementation((token, secret, callback) => {
            callback(null, user);
        });

        authenticateToken(req, res, next);

        expect(jwt.verify).toHaveBeenCalledWith('cookietoken', process.env.JWT_SECRET, expect.any(Function));
        expect(req.user).toEqual(user);
        expect(next).toHaveBeenCalled();
    });

    it('should return 403 if token is invalid', () => {
        req.headers['authorization'] = 'Bearer invalidtoken';
        jwt.verify.mockImplementation((token, secret, callback) => {
            callback(new Error('Invalid token'), null);
        });

        authenticateToken(req, res, next);

        expect(res.sendStatus).toHaveBeenCalledWith(403);
        expect(next).not.toHaveBeenCalled();
    });
});
