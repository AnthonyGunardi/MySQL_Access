const db = require('../models');

describe('Models Initialization', () => {
    // This test ensures that models/index.js runs correctly and loads models

    it('should initialize sequelize', () => {
        expect(db.sequelize).toBeDefined();
        expect(db.Sequelize).toBeDefined();
    });

    it('should load User model', () => {
        expect(db.User).toBeDefined();
        // Check if associate method was called (indirectly verifying loop)
    });

    it('should load SavedConnection model', () => {
        expect(db.SavedConnection).toBeDefined();
    });

    afterAll(async () => {
        await db.sequelize.close(); // Ensure connection closes
    });
});
