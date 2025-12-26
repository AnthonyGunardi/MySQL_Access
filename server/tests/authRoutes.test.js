const request = require('supertest');
const express = require('express');
const authRoutes = require('../routes/authRoutes');
const authController = require('../controllers/authController');

// Mock the controller methods
jest.mock('../controllers/authController', () => ({
  register: jest.fn((req, res) => res.status(201).json({ success: true })),
  login: jest.fn((req, res) => res.status(200).json({ success: true })),
  logout: jest.fn((req, res) => res.status(200).json({ success: true })),
}));

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

describe('Auth Routes', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('should call authController.register', async () => {
      const userData = { username: 'test', password: 'password' };
      await request(app).post('/api/auth/register').send(userData).expect(201);
      
      expect(authController.register).toHaveBeenCalled();
    });
  });

  describe('POST /api/auth/login', () => {
    it('should call authController.login', async () => {
      const userData = { username: 'test', password: 'password' };
      await request(app).post('/api/auth/login').send(userData).expect(200);
      
      expect(authController.login).toHaveBeenCalled();
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should call authController.logout', async () => {
      await request(app).post('/api/auth/logout').expect(200);
      
      expect(authController.logout).toHaveBeenCalled();
    });
  });
});
