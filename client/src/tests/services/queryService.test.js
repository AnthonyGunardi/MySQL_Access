import { describe, it, expect, vi } from 'vitest';
import { executeQuery, updateTableCell } from '../../services/queryService';
import api from '../../services/api';

vi.mock('../../services/api', () => ({
    default: {
        post: vi.fn(),
    },
}));

describe('Query Service', () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    describe('executeQuery', () => {
        it('should call api.post with correct arguments', async () => {
            const mockResponse = { data: { success: true } };
            api.post.mockResolvedValue(mockResponse);

            const connectionId = 123;
            const sql = 'SELECT * FROM users';

            const result = await executeQuery(connectionId, sql);

            expect(api.post).toHaveBeenCalledWith('/query/execute', {
                connectionId,
                sql,
            });
            expect(result).toEqual(mockResponse.data);
        });
    });

    describe('updateTableCell', () => {
        it('should call api.post with correct arguments', async () => {
            const mockResponse = { data: { success: true } };
            api.post.mockResolvedValue(mockResponse);

            const args = {
                connectionId: 1,
                tableName: 'users',
                pkColumn: 'id',
                pkValue: 5,
                column: 'name',
                value: 'New Name',
            };

            const result = await updateTableCell(
                args.connectionId,
                args.tableName,
                args.pkColumn,
                args.pkValue,
                args.column,
                args.value
            );

            expect(api.post).toHaveBeenCalledWith('/query/update-cell', args);
            expect(result).toEqual(mockResponse.data);
        });
    });
});
