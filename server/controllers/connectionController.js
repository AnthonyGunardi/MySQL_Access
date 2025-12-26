const { SavedConnection } = require('../models');
const { encrypt } = require('../utils/encryption');

const createConnection = async (req, res, next) => {
  try {
    const { name, host, port, db_user, db_pass, initial_db } = req.body;
    const userId = req.user.id; // Assumes auth middleware populates req.user

    const { iv, encryptedData } = encrypt(db_pass);

    const connection = await SavedConnection.create({
      name,
      host,
      port: port || 3306,
      db_user,
      db_pass_encrypted: encryptedData,
      iv,
      initial_db,
      user_id: userId,
    });

    res.status(201).json({ success: true, connection: { ...connection.toJSON(), db_pass_encrypted: undefined, iv: undefined } });
  } catch (error) {
    next(error);
  }
};

const getConnections = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const connections = await SavedConnection.findAll({
      where: { user_id: userId },
      attributes: { exclude: ['db_pass_encrypted', 'iv'] }
    });
    res.json({ success: true, connections });
  } catch (error) {
    next(error);
  }
};

const updateConnection = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, host, port, db_user, db_pass, initial_db } = req.body;
    const userId = req.user.id;

    const connection = await SavedConnection.findOne({ where: { id, user_id: userId } });
    if (!connection) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }

    const updates = { name, host, port, db_user, initial_db };
    if (db_pass) {
      const { iv, encryptedData } = encrypt(db_pass);
      updates.db_pass_encrypted = encryptedData;
      updates.iv = iv;
    }

    await connection.update(updates);

    res.json({ success: true, connection: { ...connection.toJSON(), db_pass_encrypted: undefined, iv: undefined } });
  } catch (error) {
    next(error);
  }
};

const deleteConnection = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const deleted = await SavedConnection.destroy({ where: { id, user_id: userId } });
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }

    res.json({ success: true, message: 'Connection deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createConnection,
  getConnections,
  updateConnection,
  deleteConnection
};
