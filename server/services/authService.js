const jwt = require('jsonwebtoken');
const { User } = require('../models');

class AuthService {
  async register(username, password) {
    const existingUser = await User.findOne({ where: { username } });
    if (existingUser) {
      throw new Error('Username already exists');
    }

    const user = await User.create({ username, password_hash: password });
    return user;
  }

  async login(username, password) {
    const user = await User.findOne({ where: { username } });
    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isValid = await user.validatePassword(password);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return { token, user };
  }
}

module.exports = new AuthService();
