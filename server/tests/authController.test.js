const { register, login, logout } = require('../controllers/authController');
const { User } = require('../models');
const jwt = require('jsonwebtoken');

jest.mock('../models');
jest.mock('jsonwebtoken');
jest.mock('../utils/logger');

describe('Auth Controller', () => {
  let req, res, next;

  beforeEach(() => {
    req = { body: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
      cookie: jest.fn(),
      clearCookie: jest.fn()
    };
    next = jest.fn();
    jest.clearAllMocks();
    process.env.JWT_SECRET = 'testsecret';
  });

  describe('register', () => {
    test('should register a new user successfully', async () => {
      req.body = { username: 'newuser', password: 'password123' };
      User.findOne.mockResolvedValue(null);
      User.create.mockResolvedValue({ id: 1, username: 'newuser' });

      await register(req, res, next);

      expect(User.findOne).toHaveBeenCalledWith({ where: { username: 'newuser' } });
      expect(User.create).toHaveBeenCalledWith({ username: 'newuser', password_hash: 'password123' });
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({ success: true, message: 'User registered successfully' });
    });

    test('should return 400 if user already exists', async () => {
      req.body = { username: 'existing', password: 'password123' };
      User.findOne.mockResolvedValue({ id: 1 });

      await register(req, res, next);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ success: false, error: 'Username already exists' });
    });

    test('should pass connection error to next middleware', async () => {
      req.body = { username: 'test', password: 'password' };
      const error = new Error('Database connection failed');
      User.findOne.mockRejectedValue(error);

      await register(req, res, next);

      expect(next).toHaveBeenCalledWith(error);
    });
  });

  describe('login', () => {
    test('should login successfully with valid credentials', async () => {
      req.body = { username: 'validuser', password: 'password123' };
      const mockUser = {
        id: 1,
        username: 'validuser',
        validatePassword: jest.fn().mockResolvedValue(true)
      };
      User.findOne.mockResolvedValue(mockUser);
      jwt.sign.mockReturnValue('mocktoken');

      await login(req, res, next);

      expect(mockUser.validatePassword).toHaveBeenCalledWith('password123');
      expect(res.cookie).toHaveBeenCalledWith('token', 'mocktoken', expect.any(Object));
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        token: 'mocktoken',
        user: { id: 1, username: 'validuser' }
      });
    });

    test('should return 401 for invalid credentials', async () => {
      req.body = { username: 'validuser', password: 'wrongpassword' };
      const mockUser = {
        validatePassword: jest.fn().mockResolvedValue(false)
      };
      User.findOne.mockResolvedValue(mockUser);

      await login(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ success: false, error: 'Invalid credentials' });
    });

    test('should return 401 if user not found', async () => {
      req.body = { username: 'nonexistent', password: 'password123' };
      User.findOne.mockResolvedValue(null);

      await login(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ success: false, error: 'Invalid credentials' });
    });

    test('should pass unexpected error to next middleware', async () => {
      req.body = { username: 'test', password: 'password' };
      const error = new Error('Database connection failed');
      User.findOne.mockRejectedValue(error);

      await login(req, res, next);

      expect(next).toHaveBeenCalledWith(error);
    });
  });

  describe('logout', () => {
    test('should clear cookie and return success', () => {
      logout(req, res);
      expect(res.clearCookie).toHaveBeenCalledWith('token');
      expect(res.json).toHaveBeenCalledWith({ success: true, message: 'Logged out successfully' });
    });
  });
});
