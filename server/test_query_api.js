const API_URL = 'http://localhost:5000/api';
let token = '';
let connectionId = '';

const runTest = async () => {
  try {
    // 1. Login
    console.log('Logging in...');
    const loginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'password123' })
    });
    const loginData = await loginRes.json();
    if (!loginData.success) throw new Error(loginData.error);
    token = loginData.token;
    console.log('Login successful.');

    // 2. Create Connection
    console.log('Creating connection...');
    const connRes = await fetch(`${API_URL}/connections`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        name: 'Test Internal DB',
        host: '127.0.0.1',
        port: 3306,
        db_user: 'root',
        db_pass: '', 
        initial_db: 'mysql_access_dev'
      })
    });
    const connData = await connRes.json();
    if (!connData.success) throw new Error(connData.error);
    connectionId = connData.connection.id;
    console.log('Connection created:', connectionId);

    // 3. Execute Query
    console.log('Executing query...');
    const queryRes = await fetch(`${API_URL}/query/execute`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        connectionId,
        sql: 'SELECT 1 + 1 AS solution'
      })
    });
    const queryData = await queryRes.json();
    console.log('Query Result:', queryData);

    if (queryData.success && queryData.results[0].solution === 2) {
      console.log('SUCCESS: Query executed correctly.');
    } else {
      console.error('FAILURE: Unexpected result.');
    }

  } catch (error) {
    console.error('Test Failed:', error.message);
  }
};

runTest();
