const bcrypt = require('bcrypt');

jest.mock('bcrypt');

// Mock Sequelize package purely to capture the class extension
jest.mock('sequelize', () => {
    class Model {
        static init(attrs, options) {
            this.hooks = options.hooks;
        }
    }
    return { Model };
});

describe('User Model Logic', () => {
    let User;
    const DataTypes = { UUID: 'UUID', UUIDV4: 'UUIDV4', STRING: 'STRING' };
    const sequelize = {}; // Mock sequelize instance passed to factory

    beforeEach(() => {
        jest.clearAllMocks();
        // Load the factory afresh to ensure clean class definition
        jest.isolateModules(() => {
            const factory = require('../models/user');
            User = factory(sequelize, DataTypes);
        });
    });

    it('should validate password correctly', async () => {
        const user = new User();
        user.password_hash = 'hashed';

        bcrypt.compare.mockResolvedValue(true);
        expect(await user.validatePassword('plain')).toBe(true);
        expect(bcrypt.compare).toHaveBeenCalledWith('plain', 'hashed');

        bcrypt.compare.mockResolvedValue(false);
        expect(await user.validatePassword('wrong')).toBe(false);
    });

    describe('Hooks', () => {
        it('beforeCreate should hash password if present', async () => {
            const user = { password_hash: 'plain', changed: () => true };
            bcrypt.genSalt.mockResolvedValue('salt');
            bcrypt.hash.mockResolvedValue('hashed');

            // Hook is async
            await User.hooks.beforeCreate(user);

            expect(bcrypt.genSalt).toHaveBeenCalled();
            expect(bcrypt.hash).toHaveBeenCalledWith('plain', 'salt');
            expect(user.password_hash).toBe('hashed');
        });

        it('beforeCreate should do nothing if password_hash missing', async () => {
            const user = { password_hash: null };
            await User.hooks.beforeCreate(user);
            expect(bcrypt.hash).not.toHaveBeenCalled();
        });

        it('beforeUpdate should hash password if changed', async () => {
            const user = {
                password_hash: 'newplain',
                changed: jest.fn().mockReturnValue(true)
            };
            bcrypt.genSalt.mockResolvedValue('salt');
            bcrypt.hash.mockResolvedValue('hashed');

            await User.hooks.beforeUpdate(user);

            expect(user.changed).toHaveBeenCalledWith('password_hash');
            expect(bcrypt.hash).toHaveBeenCalledWith('newplain', 'salt');
            expect(user.password_hash).toBe('hashed');
        });

        it('beforeUpdate should do nothing if password not changed', async () => {
            const user = {
                changed: jest.fn().mockReturnValue(false)
            };
            await User.hooks.beforeUpdate(user);
            expect(bcrypt.hash).not.toHaveBeenCalled();
        });
    });
});
