const AuthService = require('../services/authService');

const register = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    await AuthService.register(username, password);
    res.status(201).json({ success: true, message: 'User registered successfully' });
  } catch (error) {
    if (error.message === 'Username already exists') {
      return res.status(400).json({ success: false, error: error.message });
    }
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    const { token, user } = await AuthService.login(username, password);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });

    res.json({ success: true, token, user: { id: user.id, username: user.username } });
  } catch (error) {
    if (error.message === 'Invalid credentials') {
      return res.status(401).json({ success: false, error: error.message });
    }
    next(error);
  }
};

const logout = (req, res) => {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logged out successfully' });
};

module.exports = {
  register,
  login,
  logout
};
