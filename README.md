# MySQL Access

**MySQL Access** is a lightweight, self-hosted web-based database client for backend developers. It allows you to manage multiple MySQL database connections, execute raw SQL queries, and edit data inline, all from a secure browser interface.

## Features

*   **Secure Authentication:** User login with bcrypt password hashing.
*   **Encrypted Connections:** Target database passwords are encrypted using AES-256 before storage.
*   **Connection Management:** Create, edit, and delete database connection profiles.
*   **SQL Editor:** Monaco Editor integration for syntax highlighting and query execution.
*   **Data Grid:** View query results in a paginated table with inline editing support.
*   **Schema Management:** View table structures, truncate, and drop tables via context menu.

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, React Bootstrap, Monaco Editor |
| **Backend** | Node.js, Express.js, Sequelize (ORM) |
| **Database** | MySQL |
| **Authentication** | JWT |
| **Security** | bcrypt, Helmet.js |
| **Testing** | Jest (server), Vitest (client) |

## Prerequisites

*   **Node.js** (v14 or higher)
*   **MySQL Server** (for the internal application database)

## Installation

1.  **Clone the repository:**
    ```bash
    git clone <repository-url>
    cd MySQL_Access
    ```

2.  **Install Dependencies:**
    This project uses a root `package.json` to manage both client and server.
    ```bash
    npm install
    cd server && npm install
    cd ../client && npm install
    cd ..
    ```

## Configuration

1.  **Server Environment Variables:**
    Create a `.env` file in the `server/` directory:
    ```bash
    cp server/.env.example server/.env
    ```
    (Or create it manually with the following content):
    ```env
    PORT=5000
    NODE_ENV=development
    
    # Internal Database Configuration (Where the app stores users/connections)
    DB_HOST=127.0.0.1
    DB_USER=root
    DB_PASSWORD=your_mysql_password
    DB_NAME=mysql_access_dev
    
    # Security Secrets (CHANGE THESE IN PRODUCTION)
    JWT_SECRET=supersecretkey_change_this_in_production
    ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
    ```
    *Note: `ENCRYPTION_KEY` must be a 32-byte hex string.*

2.  **Database Setup:**
    Initialize the internal database and run migrations:
    ```bash
    cd server
    npx sequelize-cli db:create
    npx sequelize-cli db:migrate
    ```

3.  **Seed Initial User:**
    Run the seeder to create the default 'admin' user:
    ```bash
    cd server
    npm run seed
    ```
    *Note: If you receive a "Validation error", the user already exists.*

## Running the Application

From the root directory, run:

```bash
npm run dev
```

This command uses `concurrently` to start both the Backend API (Port 5000) and the Frontend Client (Port 5173).

Access the application at: **http://localhost:5173**

## Default Credentials

If you used the standard setup/seed:

*   **Username:** `admin`
*   **Password:** `password123`

## Usage Guide

1.  **Login:** Use the credentials above to sign in.
2.  **Add Connection:** Click the "+" icon in the sidebar to add a new MySQL connection.
    *   *Note: The password you enter here is encrypted before being saved.*
3.  **Select Connection:** Click a connection in the sidebar to activate it.
4.  **Run Queries:** Type SQL in the editor and press `Ctrl+Enter` or click "Run Query".
5.  **Edit Data:** Double-click any cell in the results table (for tables with a Primary Key) to edit its value inline.
6.  **Manage Tables:**
    *   Expand a connection to see its tables.
    *   Click the "..." menu next to a table to View Structure, Truncate, or Drop it.

## API Documentation

For detailed API endpoint documentation including request/response examples, see [API_Documentation.md](API_Documentation.md).

**Endpoints Overview:**
- **Auth:** Register, Login, Logout
- **Connections:** CRUD operations for database connections
- **Query:** Execute SQL, update cells, get tables/structure, truncate/drop tables

## Security Note

This application allows raw SQL execution. Ensure it is deployed in a secure environment (e.g., behind a VPN or Basic Auth) and **never** expose it directly to the public internet without additional security layers.

