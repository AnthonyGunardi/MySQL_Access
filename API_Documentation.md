# MySQL Access API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

All endpoints except `/auth/*` require authentication via JWT token stored in an HTTP-only cookie.

---

## Auth Endpoints

### Register User
```http
POST /api/auth/register
```

**Request Body:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User registered successfully"
}
```

**Errors:**
- `400` - Username already exists

---

### Login
```http
POST /api/auth/login
```

**Request Body:**
```json
{
  "username": "string",
  "password": "string"
}
```

**Response:**
```json
{
  "success": true,
  "token": "jwt-token",
  "user": {
    "id": 1,
    "username": "string"
  }
}
```

**Errors:**
- `401` - Invalid credentials

---

### Logout
```http
POST /api/auth/logout
```

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

## Connection Endpoints

> **Note:** All connection endpoints require authentication.

### Create Connection
```http
POST /api/connections
```

**Request Body:**
```json
{
  "name": "Production DB",
  "host": "localhost",
  "port": 3306,
  "db_user": "root",
  "db_pass": "password",
  "initial_db": "mydb"
}
```

**Response:**
```json
{
  "success": true,
  "connection": {
    "id": 1,
    "name": "Production DB",
    "host": "localhost",
    "port": 3306,
    "db_user": "root",
    "initial_db": "mydb"
  }
}
```

---

### Get All Connections
```http
GET /api/connections
```

**Response:**
```json
{
  "success": true,
  "connections": [
    {
      "id": 1,
      "name": "Production DB",
      "host": "localhost",
      "port": 3306,
      "db_user": "root",
      "initial_db": "mydb"
    }
  ]
}
```

---

### Update Connection
```http
PUT /api/connections/:id
```

**Request Body:**
```json
{
  "name": "Updated Name",
  "host": "localhost",
  "port": 3306,
  "db_user": "root",
  "db_pass": "newpassword",
  "initial_db": "mydb"
}
```

> **Note:** `db_pass` is optional. If omitted, password remains unchanged.

**Response:**
```json
{
  "success": true,
  "connection": { ... }
}
```

**Errors:**
- `404` - Connection not found

---

### Delete Connection
```http
DELETE /api/connections/:id
```

**Response:**
```json
{
  "success": true
}
```

**Errors:**
- `404` - Connection not found

---

## Query Endpoints

> **Note:** All query endpoints require authentication.

### Execute SQL Query
```http
POST /api/query/execute
```

**Request Body:**
```json
{
  "connectionId": 1,
  "sql": "SELECT * FROM users LIMIT 10"
}
```

**Response:**
```json
{
  "success": true,
  "results": [
    { "id": 1, "name": "Alice" }
  ],
  "meta": [
    {
      "name": "id",
      "orgName": "id",
      "table": "users",
      "type": 3,
      "flags": 16899,
      "isPrimaryKey": true
    }
  ]
}
```

**Errors:**
- `400` - SQL query is required / SQL syntax error
- `404` - Connection not found

---

### Update Cell
```http
POST /api/query/update-cell
```

**Request Body:**
```json
{
  "connectionId": 1,
  "tableName": "users",
  "pkColumn": "id",
  "pkValue": 1,
  "column": "name",
  "value": "Bob"
}
```

**Response:**
```json
{
  "success": true,
  "affectedRows": 1
}
```

---

### Get Tables
```http
GET /api/query/tables?connectionId=1
```

**Response:**
```json
{
  "success": true,
  "tables": ["users", "posts", "comments"]
}
```

---

### Get Table Structure
```http
GET /api/query/structure?connectionId=1&tableName=users
```

**Response:**
```json
{
  "success": true,
  "structure": [
    {
      "Field": "id",
      "Type": "int",
      "Null": "NO",
      "Key": "PRI",
      "Default": null,
      "Extra": "auto_increment"
    },
    {
      "Field": "name",
      "Type": "varchar(255)",
      "Null": "YES",
      "Key": "",
      "Default": null,
      "Extra": ""
    }
  ]
}
```

---

### Truncate Table
```http
POST /api/query/truncate
```

**Request Body:**
```json
{
  "connectionId": 1,
  "tableName": "users"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Table truncated successfully"
}
```

---

### Drop Table
```http
POST /api/query/drop
```

**Request Body:**
```json
{
  "connectionId": 1,
  "tableName": "users"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Table dropped successfully"
}
```

---

## Error Response Format

All errors follow this format:

```json
{
  "success": false,
  "error": "Error message description"
}
```

SQL errors include additional information:

```json
{
  "success": false,
  "error": "Table 'mydb.nonexistent' doesn't exist",
  "code": "ER_NO_SUCH_TABLE"
}
```

---

## HTTP Status Codes

| Code | Description |
|------|-------------|
| 200  | Success |
| 201  | Created |
| 400  | Bad Request (validation error, SQL error) |
| 401  | Unauthorized (invalid credentials, no token) |
| 404  | Not Found |
| 500  | Internal Server Error |
