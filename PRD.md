# Product Requirements Document (PRD): MySQL Access

| Project Metadata | Details |
| :--- | :--- |
| **Project Name** | MySQL Access |
| **Version** | 1.0.0 |
| **Status** | Approved for Development |
| **Last Updated** | December 5, 2025 |
| **Target Audience** | Backend Developers |
| **Hosting** | Linux VPS |

---

## 1. Executive Summary
**MySQL Access** is a lightweight, self-hosted web-based database client designed for backend developers. It provides a secure environment to manage multiple database connections, execute complex SQL queries, and perform quick data/schema edits via a browser interface, eliminating the need for desktop clients and allowing for safe remote database management.

---

## 2. Technical Architecture & Stack

### 2.1 High-Level Architecture
The application uses a **Split-Data Strategy**:
1.  **Internal App DB:** Uses **Sequelize** to manage application state (Users, Saved Connections, Settings).
2.  **External Target DBs:** Uses **Raw `mysql2` drivers** to execute dynamic user queries against target databases.

### 2.2 Tech Stack
* **Frontend:**
    * **Framework:** React.js
    * **UI Library:** Bootstrap 5 (via `react-bootstrap`)
    * **Code Editor:** Monaco Editor (for SQL syntax highlighting)
    * **State Management:** React Context or Redux Toolkit
* **Backend:**
    * **Runtime:** Node.js
    * **Framework:** Express.js
    * **ORM:** Sequelize (Internal DB only)
    * **Drivers:** `mysql2` (for raw query execution)
    * **Security:** `bcrypt` (User passwords), `crypto` module (AES-256 for DB connection passwords)
* **Infrastructure:**
    * **OS:** Linux (Ubuntu/Debian)

---

## 3. Functional Requirements

### 3.1 Authentication & Security (Auth)
* **REQ-01:** System must support **username/password** login for application access.
* **REQ-02:** Application user passwords must be hashed using `bcrypt`.
* **REQ-03:** **Critical Security:** Saved passwords for target database connections must be encrypted using reversible encryption (AES-256-CBC or GCM) before storage. They are only decrypted in memory when establishing a connection.
* **REQ-04:** JWT (JSON Web Tokens) or Secure HttpOnly Cookies will be used for session management.

### 3.2 Connection Management (Conn)
* **REQ-05:** Users can Create, Read, Update, and Delete (CRUD) connection profiles.
* **REQ-06:** A connection profile includes: `Name`, `Host`, `Port` (default 3306), `User`, `Password`, `Database`.
* **REQ-07:** Users can trigger a "Test Connection" action to validate credentials before saving.
* **REQ-08:** Passwords in the UI must be masked/hidden by default.

### 3.3 Query Editor (Editor)
* **REQ-09:** Interface must provide a split-pane view: SQL Input (Top) and Results (Bottom).
* **REQ-10:** Editor must support SQL syntax highlighting and basic auto-completion.
* **REQ-11:** Users can execute a query via a "Run" button or keyboard shortcut (`Ctrl+Enter`).
* **REQ-12:** System must handle and display SQL syntax errors clearly in a red alert box.

### 3.4 Data Viewing & Editing (Data)
* **REQ-13:** Query results must be rendered in a responsive Bootstrap Table.
* **REQ-14:** **Inline Editing:** If a result set includes a Primary Key, users can double-click a cell to edit the value.
* **REQ-15:** On cell save, the backend generates and executes the specific `UPDATE` statement.
* **REQ-16:** Pagination must be implemented for result sets exceeding 50 rows.

### 3.5 Schema Management (Schema)
* **REQ-17:** Sidebar navigation must list all tables in the active database connection.
* **REQ-18:** Clicking a table name displays the table structure (Column Name, Type, Nullable, Default, Key).
* **REQ-19:** Context menu options: `Refresh`, `Truncate Table`, `Drop Table` (requires confirmation modal).

---

## 4. Data Models (Internal Database)

### 4.1 Users Table
| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID | Primary Key |
| `username` | String | Unique |
| `password_hash` | String | Bcrypt hash |
| `created_at` | Date | |

### 4.2 SavedConnections Table
| Column | Type | Notes |
| :--- | :--- | :--- |
| `id` | UUID | Primary Key |
| `user_id` | UUID | Foreign Key -> Users.id |
| `name` | String | Friendly name (e.g., "Production DB") |
| `host` | String | |
| `port` | Integer | Default 3306 |
| `db_user` | String | |
| `db_pass_encrypted` | Text | **AES Encrypted String** |
| `initial_db` | String | |
| `iv` | String | Initialization Vector for decryption |

---

## 5. UI/UX Guidelines
* **Theme:** Dark Mode by default (Developer centric).
* **Layout:** Sidebar for Connections/Tables; Main Content for Editor/Results.
* **Responsiveness:** Mobile-optimized, but functional on desktop.
* **Feedback:** Toast notifications for success/failure events.

---

## 6. Risk Assessment & Mitigation
| Risk | Severity | Mitigation Strategy |
| :--- | :--- | :--- |
| **Arbitrary Code Injection** | Critical | Use parameterized queries for internal logic. For the SQL Editor, we inherently allow SQL execution, but we must sandbox the connection to the specific credentials provided by the user. |
| **Open Port Attacks** | High | App should not be exposed on root ports (80/443) without a reverse proxy (Nginx) and SSL (Let's Encrypt). |
| **Long Running Queries** | Medium | Implement a hard timeout (e.g., 30s) on the backend API for query execution to prevent locking the Node process. |

---

## 7. Roadmap

1.  **Phase 1: Foundation:** Project scaffolding, Sequelize initialization.
2.  **Phase 2: Authentication:** Login API, JWT implementation, Encryption helper functions.
3.  **Phase 3: Connection Manager:** CRUD API for connections, Sidebar UI.
4.  **Phase 4: The Core (Editor):** Monaco Editor integration, Raw SQL API endpoint.
5.  **Phase 5: Data Grid:** Table rendering, Pagination, Inline Editing logic.
6.  **Phase 6: Schema Management:** Sidebar Table List, Table Structure View, Context Menu (Refresh, Truncate, Drop).
7.  **Phase 7: UI Polish & Mobile Responsiveness:** Modern Login Page, Make Editor & Table Responsive.
8.  **Phase 8: User Management:** Create Admin User Seeder.
9.  **Phase 9: Unit Testing:** Setup Jest & Create Tests.
10. **Phase 10: Documentation:** Create README.md.