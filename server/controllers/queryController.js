const mysql = require('mysql2/promise');
const { SavedConnection } = require('../models');
const { decrypt } = require('../utils/encryption');

const executeQuery = async (req, res, next) => {
  let connection;
  try {
    const { connectionId, sql } = req.body;
    const userId = req.user.id;

    if (!sql) {
      return res.status(400).json({ success: false, error: 'SQL query is required' });
    }

    // 1. Fetch connection details
    const savedConn = await SavedConnection.findOne({ where: { id: connectionId, user_id: userId } });
    if (!savedConn) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }

    // 2. Decrypt password
    const dbPassword = decrypt({
      iv: savedConn.iv,
      encryptedData: savedConn.db_pass_encrypted
    });

    // 3. Create dynamic connection
    const connectionConfig = {
      host: savedConn.host,
      port: savedConn.port,
      user: savedConn.db_user,
      password: dbPassword,
      database: savedConn.initial_db,
      dateStrings: true, // Return dates as strings to avoid timezone issues
      multipleStatements: true // Allow multiple statements if needed (be careful with injection, but this is a dev tool)
    };

    connection = await mysql.createConnection(connectionConfig);

    // 4. Execute query
    const [results, fields] = await connection.query(sql);

    // 5. Format response
    // mysql2 returns [rows, fields] for SELECT
    // For other queries (UPDATE, INSERT), results is an object

    res.json({
      success: true,
      results: results,
      meta: fields ? fields.map(f => ({
        name: f.name,
        orgName: f.orgName,
        table: f.orgTable,
        type: f.type,
        flags: f.flags,
        // Helper to check if it's a primary key (approximate, depends on driver version)
        isPrimaryKey: (f.flags & 0x2) === 0x2 // PRI_KEY_FLAG is usually 2
      })) : null
    });

  } catch (error) {
    // Handle SQL errors specifically to show them nicely to the user
    if (error.code && error.sqlMessage) {
      return res.status(400).json({
        success: false,
        error: error.sqlMessage,
        code: error.code
      });
    }
    next(error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

const updateCell = async (req, res, next) => {
  let connection;
  try {
    const { connectionId, tableName, pkColumn, pkValue, column, value } = req.body;
    const userId = req.user.id;

    if (!tableName || !pkColumn || !column) {
      return res.status(400).json({ success: false, error: 'Missing required fields for update' });
    }

    // 1. Fetch connection details
    const savedConn = await SavedConnection.findOne({ where: { id: connectionId, user_id: userId } });
    if (!savedConn) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }

    // 2. Decrypt password
    const dbPassword = decrypt({
      iv: savedConn.iv,
      encryptedData: savedConn.db_pass_encrypted
    });

    // 3. Create dynamic connection
    connection = await mysql.createConnection({
      host: savedConn.host,
      port: savedConn.port,
      user: savedConn.db_user,
      password: dbPassword,
      database: savedConn.initial_db
    });

    // 4. Execute UPDATE
    // UPDATE tableName SET column = value WHERE pkColumn = pkValue
    const sql = 'UPDATE ?? SET ?? = ? WHERE ?? = ?';
    const params = [tableName, column, value, pkColumn, pkValue];

    await connection.query(sql, params);

    res.json({ success: true, message: 'Cell updated successfully' });

  } catch (error) {
    if (error.code && error.sqlMessage) {
      return res.status(400).json({ success: false, error: error.sqlMessage, code: error.code });
    }
    next(error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
};

const getTables = async (req, res, next) => {
  let connection;
  try {
    const { connectionId } = req.query;
    const userId = req.user.id;

    if (!connectionId) {
      return res.status(400).json({ success: false, error: 'Connection ID is required' });
    }

    const savedConn = await SavedConnection.findOne({ where: { id: connectionId, user_id: userId } });
    if (!savedConn) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }

    const dbPassword = decrypt({
      iv: savedConn.iv,
      encryptedData: savedConn.db_pass_encrypted
    });

    // If no initial_db is set, we can't show tables.
    // Alternatively, we could show all databases, but for now let's return empty or error.
    if (!savedConn.initial_db) {
      return res.json({ success: true, tables: [] });
    }

    connection = await mysql.createConnection({
      host: savedConn.host,
      port: savedConn.port,
      user: savedConn.db_user,
      password: dbPassword,
      database: savedConn.initial_db
    });

    const [tables] = await connection.query('SHOW TABLES');
    // Extract table names from the result objects (key is usually "Tables_in_dbname")
    const tableNames = tables.map(t => Object.values(t)[0]);

    res.json({ success: true, tables: tableNames });

  } catch (error) {
    if (error.code) {
      return res.status(400).json({
        success: false,
        error: `Database Error: ${error.message}`,
        code: error.code
      });
    }
    next(error);
  } finally {
    if (connection) await connection.end();
  }
};

const getTableStructure = async (req, res, next) => {
  let connection;
  try {
    const { connectionId, tableName } = req.query;
    const userId = req.user.id;

    if (!connectionId || !tableName) {
      return res.status(400).json({ success: false, error: 'Connection ID and Table Name are required' });
    }

    const savedConn = await SavedConnection.findOne({ where: { id: connectionId, user_id: userId } });
    if (!savedConn) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }

    const dbPassword = decrypt({
      iv: savedConn.iv,
      encryptedData: savedConn.db_pass_encrypted
    });

    connection = await mysql.createConnection({
      host: savedConn.host,
      port: savedConn.port,
      user: savedConn.db_user,
      password: dbPassword,
      database: savedConn.initial_db
    });

    const [columns] = await connection.query(`DESCRIBE ??`, [tableName]);
    res.json({ success: true, structure: columns });

  } catch (error) {
    next(error);
  } finally {
    if (connection) await connection.end();
  }
};

const truncateTable = async (req, res, next) => {
  let connection;
  try {
    const { connectionId, tableName } = req.body;
    const userId = req.user.id;

    if (!connectionId || !tableName) {
      return res.status(400).json({ success: false, error: 'Connection ID and Table Name are required' });
    }

    const savedConn = await SavedConnection.findOne({ where: { id: connectionId, user_id: userId } });
    if (!savedConn) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }

    const dbPassword = decrypt({
      iv: savedConn.iv,
      encryptedData: savedConn.db_pass_encrypted
    });

    connection = await mysql.createConnection({
      host: savedConn.host,
      port: savedConn.port,
      user: savedConn.db_user,
      password: dbPassword,
      database: savedConn.initial_db
    });

    await connection.query(`TRUNCATE TABLE ??`, [tableName]);
    res.json({ success: true, message: `Table ${tableName} truncated` });

  } catch (error) {
    next(error);
  } finally {
    if (connection) await connection.end();
  }
};

const dropTable = async (req, res, next) => {
  let connection;
  try {
    const { connectionId, tableName } = req.body;
    const userId = req.user.id;

    if (!connectionId || !tableName) {
      return res.status(400).json({ success: false, error: 'Connection ID and Table Name are required' });
    }

    const savedConn = await SavedConnection.findOne({ where: { id: connectionId, user_id: userId } });
    if (!savedConn) {
      return res.status(404).json({ success: false, error: 'Connection not found' });
    }

    const dbPassword = decrypt({
      iv: savedConn.iv,
      encryptedData: savedConn.db_pass_encrypted
    });

    connection = await mysql.createConnection({
      host: savedConn.host,
      port: savedConn.port,
      user: savedConn.db_user,
      password: dbPassword,
      database: savedConn.initial_db
    });

    await connection.query(`DROP TABLE ??`, [tableName]);
    res.json({ success: true, message: `Table ${tableName} dropped` });

  } catch (error) {
    next(error);
  } finally {
    if (connection) await connection.end();
  }
};

module.exports = {
  executeQuery,
  updateCell,
  getTables,
  getTableStructure,
  truncateTable,
  dropTable
};
