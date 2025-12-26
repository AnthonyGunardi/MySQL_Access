const connectionController = require('../controllers/connectionController');
const { SavedConnection } = require('../models');
const { encrypt } = require('../utils/encryption');

jest.mock('../models');
jest.mock('../utils/encryption');

describe('Connection Controller', () => {
    let req, res, next;

    beforeEach(() => {
        req = {
            body: {},
            params: {},
            user: { id: 1 }
        };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
        next = jest.fn();
        jest.clearAllMocks();
    });

    describe('createConnection', () => {
        it('should create a connection successfully', async () => {
            req.body = { name: 'Test DB', db_pass: 'password' };
            encrypt.mockReturnValue({ iv: 'iv', encryptedData: 'encrypted' });
            SavedConnection.create.mockResolvedValue({
                toJSON: () => ({ id: 1, name: 'Test DB' })
            });

            await connectionController.createConnection(req, res, next);

            expect(SavedConnection.create).toHaveBeenCalled();
            expect(encrypt).toHaveBeenCalledWith('password');
            expect(res.status).toHaveBeenCalledWith(201);
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
        });

        it('should handle errors', async () => {
            const error = new Error('Create failed');
            SavedConnection.create.mockRejectedValue(error);
            await connectionController.createConnection(req, res, next);
            expect(next).toHaveBeenCalledWith(error);
        });
    });

    describe('getConnections', () => {
        it('should return connections without sensitive data', async () => {
            SavedConnection.findAll.mockResolvedValue([{ id: 1, name: 'Test' }]);
            await connectionController.getConnections(req, res, next);
            expect(SavedConnection.findAll).toHaveBeenCalledWith(expect.objectContaining({
                attributes: { exclude: ['db_pass_encrypted', 'iv'] }
            }));
            expect(res.json).toHaveBeenCalledWith({ success: true, connections: [{ id: 1, name: 'Test' }] });
        });

        it('should handle errors', async () => {
            const error = new Error('Find failed');
            SavedConnection.findAll.mockRejectedValue(error);
            await connectionController.getConnections(req, res, next);
            expect(next).toHaveBeenCalledWith(error);
        });
    });

    describe('updateConnection', () => {
        it('should update connection including password if provided', async () => {
            req.params.id = 1;
            req.body = { name: 'Updated', db_pass: 'newpass' };
            const mockConn = { update: jest.fn(), toJSON: () => ({ id: 1 }) };
            SavedConnection.findOne.mockResolvedValue(mockConn);
            encrypt.mockReturnValue({ iv: 'newiv', encryptedData: 'newenc' });

            await connectionController.updateConnection(req, res, next);

            expect(mockConn.update).toHaveBeenCalledWith(expect.objectContaining({
                name: 'Updated',
                db_pass_encrypted: 'newenc'
            }));
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
        });

        it('should update connection WITHOUT password (Line 54 branch)', async () => {
            req.params.id = 1;
            req.body = { name: 'Updated Name Only' }; // No db_pass
            const mockConn = { update: jest.fn(), toJSON: () => ({ id: 1, name: 'Updated Name Only' }) };
            SavedConnection.findOne.mockResolvedValue(mockConn);

            await connectionController.updateConnection(req, res, next);

            // Ensure encrypt was NOT called since no password provided
            expect(encrypt).not.toHaveBeenCalled();
            // Ensure update was called without password fields
            expect(mockConn.update).toHaveBeenCalledWith(expect.not.objectContaining({
                db_pass_encrypted: expect.anything()
            }));
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
        });

        it('should return 404 if connection not found', async () => {
            req.params.id = 999;
            SavedConnection.findOne.mockResolvedValue(null);
            await connectionController.updateConnection(req, res, next);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should handle errors', async () => {
            const error = new Error('Update failed');
            SavedConnection.findOne.mockRejectedValue(error);
            await connectionController.updateConnection(req, res, next);
            expect(next).toHaveBeenCalledWith(error);
        });
    });

    describe('deleteConnection', () => {
        it('should delete connection', async () => {
            req.params.id = 1;
            SavedConnection.destroy.mockResolvedValue(1); // 1 row deleted
            await connectionController.deleteConnection(req, res, next);
            expect(SavedConnection.destroy).toHaveBeenCalled();
            expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
        });

        it('should return 404 if connection not found', async () => {
            req.params.id = 999;
            SavedConnection.destroy.mockResolvedValue(0);
            await connectionController.deleteConnection(req, res, next);
            expect(res.status).toHaveBeenCalledWith(404);
        });

        it('should handle errors', async () => {
            const error = new Error('Delete failed');
            SavedConnection.destroy.mockRejectedValue(error);
            await connectionController.deleteConnection(req, res, next);
            expect(next).toHaveBeenCalledWith(error);
        });
    });
});
