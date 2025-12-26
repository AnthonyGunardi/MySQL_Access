const queryController = require('../controllers/queryController');
const { SavedConnection } = require('../models');
const { decrypt } = require('../utils/encryption');
const mysql = require('mysql2/promise');

jest.mock('../models');
jest.mock('../utils/encryption');
jest.mock('mysql2/promise');

describe('Query Controller', () => {
    let req, res, next, mockConnection;

    beforeEach(() => {
        req = {
            body: {},
            query: {},
            user: { id: 1 }
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
        next = jest.fn();
        mockConnection = {
            query: jest.fn(),
            end: jest.fn()
        };
        mysql.createConnection.mockResolvedValue(mockConnection);
        SavedConnection.findOne.mockReset();
        decrypt.mockReturnValue('decoded_password');
        jest.clearAllMocks();
    });

    describe('executeQuery', () => {
        it('should return 400 if sql missing', async () => {
            req.body = { connectionId: 1 };
            await queryController.executeQuery(req, res, next);
            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'SQL query is required' }));
        });

        it('should return 404 if connection not found', async () => {
            req.body = { connectionId: 1, sql: 'SELECT 1' };
            SavedConnection.findOne.mockResolvedValue(null);
            await queryController.executeQuery(req, res, next);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should execute query successfully with meta data', async () => {
            req.body = { connectionId: 1, sql: 'SELECT * FROM users' };
            SavedConnection.findOne.mockResolvedValue({ iv: 'iv', db_pass_encrypted: 'enc' });
            const fields = [{
                name: 'id',
                orgName: 'id',
                orgTable: 'users',
                type: 3,
                flags: 2 // PRI_KEY
            }];
            mockConnection.query.mockResolvedValue([[{ id: 1 }], fields]);

            await queryController.executeQuery(req, res, next);

            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
                success: true,
                results: [{ id: 1 }],
                meta: expect.arrayContaining([expect.objectContaining({ isPrimaryKey: true })])
            }));
        });

        it('should execute non-select query successfully (no meta)', async () => {
            req.body = { connectionId: 1, sql: 'UPDATE users SET name="A"' };
            SavedConnection.findOne.mockResolvedValue({});
            mockConnection.query.mockResolvedValue([{ affectedRows: 1 }, undefined]);

            await queryController.executeQuery(req, res, next);

            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, meta: null }));
        });

        it('should handle SQL errors with codes', async () => {
            req.body = { connectionId: 1, sql: 'BAD SQL' };
            SavedConnection.findOne.mockResolvedValue({});
            const err = new Error('Syntax Error');
            err.code = 'ER_SYNTAX';
            err.sqlMessage = 'You have an error in your SQL syntax';
            mockConnection.query.mockRejectedValue(err);

            await queryController.executeQuery(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'ER_SYNTAX' }));
            expect(mockConnection.end).toHaveBeenCalled();
        });

        it('should pass generic errors to next', async () => {
            req.body = { connectionId: 1, sql: 'SELECT 1' };
            SavedConnection.findOne.mockRejectedValue(new Error('DB Fail'));
            await queryController.executeQuery(req, res, next);
            expect(next).toHaveBeenCalledWith(expect.any(Error));
        });
    });

    describe('updateCell', () => {
        it('should return 400 validation error', async () => {
            req.body = { connectionId: 1 };
            await queryController.updateCell(req, res, next);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 404 if connection not found', async () => {
            req.body = { connectionId: 1, tableName: 't', pkColumn: 'id', pkValue: 1, column: 'c', value: 'v' };
            SavedConnection.findOne.mockResolvedValue(null);
            await queryController.updateCell(req, res, next);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should handle SQL error', async () => {
            req.body = { connectionId: 1, tableName: 't', pkColumn: 'id', pkValue: 1, column: 'c', value: 'v' };
            SavedConnection.findOne.mockResolvedValue({});
            const err = new Error('SQL');
            err.code = 'ERR';
            err.sqlMessage = 'Msg';
            mockConnection.query.mockRejectedValue(err);
            await queryController.updateCell(req, res, next);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should pass generic errors to next (Line 123)', async () => {
            req.body = { connectionId: 1, tableName: 't', pkColumn: 'id', pkValue: 1, column: 'c', value: 'v' };
            SavedConnection.findOne.mockResolvedValue({});
            // Generic error without code or sqlMessage
            mockConnection.query.mockRejectedValue(new Error('Generic Error'));
            await queryController.updateCell(req, res, next);
            expect(next).toHaveBeenCalledWith(expect.any(Error));
        });

        it('should update cell successfully', async () => {
            req.body = {
                connectionId: 1,
                tableName: 'users',
                pkColumn: 'id',
                pkValue: 1,
                column: 'name',
                value: 'NewName'
            };
            SavedConnection.findOne.mockResolvedValue({});
            mockConnection.query.mockResolvedValue([]);

            await queryController.updateCell(req, res, next);

            expect(mockConnection.query).toHaveBeenCalledWith(
                expect.stringContaining('UPDATE'),
                ['users', 'name', 'NewName', 'id', 1]
            );
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
        });
    });

    describe('getTables', () => {
        it('should return 400 if connectionId missing', async () => {
            req.query = {};
            await queryController.getTables(req, res, next);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 404 if connection not found', async () => {
            req.query = { connectionId: 1 };
            SavedConnection.findOne.mockResolvedValue(null);
            await queryController.getTables(req, res, next);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should handle database error with code', async () => {
            req.query = { connectionId: 1 };
            SavedConnection.findOne.mockResolvedValue({ initial_db: 'test' });
            const err = new Error('DB');
            err.code = 'ERR';
            mockConnection.query.mockRejectedValue(err);
            await queryController.getTables(req, res, next);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should pass generic errors to next (Line 179)', async () => {
            req.query = { connectionId: 1 };
            SavedConnection.findOne.mockResolvedValue({ initial_db: 'test' });
            // Error without .code
            mockConnection.query.mockRejectedValue(new Error('Generic'));
            await queryController.getTables(req, res, next);
            expect(next).toHaveBeenCalledWith(expect.any(Error));
        });

        it('should return tables list', async () => {
            req.query = { connectionId: 1 };
            SavedConnection.findOne.mockResolvedValue({ initial_db: 'test_db' });
            mockConnection.query.mockResolvedValue([
                [{ 'Tables_in_test_db': 'users' }, { 'Tables_in_test_db': 'posts' }]
            ]);

            await queryController.getTables(req, res, next);

            expect(res.json).toHaveBeenCalledWith({ success: true, tables: ['users', 'posts'] });
        });

        it('should handle error when initial_db missing', async () => {
            req.query = { connectionId: 1 };
            SavedConnection.findOne.mockResolvedValue({ initial_db: null });
            await queryController.getTables(req, res, next);
            expect(res.json).toHaveBeenCalledWith({ success: true, tables: [] });
        });
    });

    describe('getTableStructure', () => {
        it('should return 400 if params missing', async () => {
            req.query = { connectionId: 1 };
            await queryController.getTableStructure(req, res, next);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 404 if connection not found', async () => {
            req.query = { connectionId: 1, tableName: 't' };
            SavedConnection.findOne.mockResolvedValue(null);
            await queryController.getTableStructure(req, res, next);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should pass generic errors to next (Line 217)', async () => {
            req.query = { connectionId: 1, tableName: 't' };
            SavedConnection.findOne.mockResolvedValue({});
            mockConnection.query.mockRejectedValue(new Error('Describe Failed'));
            await queryController.getTableStructure(req, res, next);
            expect(next).toHaveBeenCalledWith(expect.any(Error));
        });

        it('should return structure', async () => {
            req.query = { connectionId: 1, tableName: 'users' };
            SavedConnection.findOne.mockResolvedValue({});
            const columns = [{ Field: 'id', Type: 'int' }];
            mockConnection.query.mockResolvedValue([columns]);

            await queryController.getTableStructure(req, res, next);
            expect(res.json).toHaveBeenCalledWith({ success: true, structure: columns });
        });
    });

    describe('truncateTable', () => {
        it('should return 400 if params missing', async () => {
            req.body = { connectionId: 1 };
            await queryController.truncateTable(req, res, next);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 404 if connection not found', async () => {
            req.body = { connectionId: 1, tableName: 't' };
            SavedConnection.findOne.mockResolvedValue(null);
            await queryController.truncateTable(req, res, next);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should pass generic errors to next (Line 255)', async () => {
            req.body = { connectionId: 1, tableName: 't' };
            SavedConnection.findOne.mockResolvedValue({});
            mockConnection.query.mockRejectedValue(new Error('Truncate Failed'));
            await queryController.truncateTable(req, res, next);
            expect(next).toHaveBeenCalledWith(expect.any(Error));
        });

        it('should truncate successfully', async () => {
            req.body = { connectionId: 1, tableName: 'users' };
            SavedConnection.findOne.mockResolvedValue({});
            mockConnection.query.mockResolvedValue([]);

            await queryController.truncateTable(req, res, next);
            expect(mockConnection.query).toHaveBeenCalledWith('TRUNCATE TABLE ??', ['users']);
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
        });
    });

    describe('dropTable', () => {
        it('should return 400 if params missing', async () => {
            req.body = { connectionId: 1 };
            await queryController.dropTable(req, res, next);
            expect(res.status).toHaveBeenCalledWith(400);
        });

        it('should return 404 if connection not found', async () => {
            req.body = { connectionId: 1, tableName: 't' };
            SavedConnection.findOne.mockResolvedValue(null);
            await queryController.dropTable(req, res, next);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should pass generic errors to next (Line 293)', async () => {
            req.body = { connectionId: 1, tableName: 't' };
            SavedConnection.findOne.mockResolvedValue({});
            mockConnection.query.mockRejectedValue(new Error('Drop Failed'));
            await queryController.dropTable(req, res, next);
            expect(next).toHaveBeenCalledWith(expect.any(Error));
        });

        it('should drop successfully', async () => {
            req.body = { connectionId: 1, tableName: 'users' };
            SavedConnection.findOne.mockResolvedValue({});
            mockConnection.query.mockResolvedValue([]);

            await queryController.dropTable(req, res, next);
            expect(mockConnection.query).toHaveBeenCalledWith('DROP TABLE ??', ['users']);
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
        });
    });
});
