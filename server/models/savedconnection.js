'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class SavedConnection extends Model {
    static associate(models) {
      SavedConnection.belongsTo(models.User, { foreignKey: 'user_id' });
    }
  }
  SavedConnection.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    host: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    port: {
      type: DataTypes.INTEGER,
      defaultValue: 3306,
    },
    db_user: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    db_pass_encrypted: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    initial_db: DataTypes.STRING,
    iv: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
    }
  }, {
    sequelize,
    modelName: 'SavedConnection',
  });
  return SavedConnection;
};