const mysql = require('mysql2/promise');
require('dotenv').config();

const checkSchema = async () => {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log(`Connected to ${process.env.DB_NAME}`);

    const [tables] = await connection.query('SHOW TABLES');
    console.log('Tables:', tables.map(t => Object.values(t)[0]));

    for (const t of tables) {
      const tableName = Object.values(t)[0];
      if (tableName === 'SequelizeMeta') continue;

      console.log(`\nTable: ${tableName}`);
      const [columns] = await connection.query(`DESCRIBE ${tableName}`);
      columns.forEach(col => {
        console.log(` - ${col.Field} (${col.Type}) ${col.Null === 'YES' ? 'NULL' : 'NOT NULL'} ${col.Key}`);
      });
    }

    await connection.end();
  } catch (error) {
    console.error('Error:', error.message);
  }
};

checkSchema();
