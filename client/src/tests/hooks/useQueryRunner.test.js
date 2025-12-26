import { renderHook, act, waitFor } from '@testing-library/react';
import { useQueryRunner } from '../../hooks/useQueryRunner';
import { executeQuery, updateTableCell } from '../../services/queryService';
import { vi } from 'vitest';

vi.mock('../../services/queryService');

describe('useQueryRunner', () => {
    const mockConnection = { id: 1, name: 'Test DB' };

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should initialize with default state', () => {
        const { result } = renderHook(() => useQueryRunner(mockConnection));

        expect(result.current.sql).toBe('SELECT * FROM users LIMIT 10;');
        expect(result.current.results).toBeNull();
        expect(result.current.meta).toBeNull();
        expect(result.current.loading).toBe(false);
        expect(result.current.error).toBe('');
    });

    it('should set error if no active connection', async () => {
        const { result } = renderHook(() => useQueryRunner(null));

        await act(async () => {
            await result.current.runQuery();
        });

        expect(result.current.error).toBe('Please select a connection first.');
    });

    it('should run query successfully', async () => {
        const mockData = {
            success: true,
            results: [{ id: 1, name: 'Alice' }],
            meta: [{ name: 'id', isPrimaryKey: true }],
        };
        executeQuery.mockResolvedValue(mockData);

        const { result } = renderHook(() => useQueryRunner(mockConnection));

        await act(async () => {
            await result.current.runQuery();
        });

        expect(executeQuery).toHaveBeenCalledWith(1, result.current.sql);
        expect(result.current.results).toEqual(mockData.results);
        expect(result.current.meta).toEqual(mockData.meta);
        expect(result.current.loading).toBe(false);
        expect(result.current.error).toBe('');
    });

    it('should handle query error', async () => {
        const error = { response: { data: { error: 'Syntax Error' } } };
        executeQuery.mockRejectedValue(error);

        const { result } = renderHook(() => useQueryRunner(mockConnection));

        await act(async () => {
            await result.current.runQuery();
        });

        expect(result.current.error).toBe('Syntax Error');
        expect(result.current.loading).toBe(false);
        expect(result.current.results).toBeNull();
    });

    it('should handle update cell', async () => {
        const mockData = {
            success: true,
            results: [{ id: 1, name: 'Alice' }],
            meta: [{ name: 'id', isPrimaryKey: true, table: 'users' }],
        };
        executeQuery.mockResolvedValue(mockData);
        updateTableCell.mockResolvedValue({ success: true });

        const { result } = renderHook(() => useQueryRunner(mockConnection));

        await act(async () => {
            await result.current.runQuery();
        });

        await act(async () => {
            await result.current.updateCell({ id: 1, name: 'Alice' }, 'name', 'Bob');
        });

        expect(updateTableCell).toHaveBeenCalledWith(1, 'users', 'id', 1, 'name', 'Bob');
        expect(executeQuery).toHaveBeenCalledTimes(2);
    });

    it('should not update if no meta (primary key check)', async () => {
        const { result } = renderHook(() => useQueryRunner(mockConnection));

        await act(async () => {
            await result.current.updateCell({}, 'name', 'Bob');
        });

        expect(updateTableCell).not.toHaveBeenCalled();
    });

    it('should error if no primary key found', async () => {
        const mockData = {
            success: true,
            results: [{ name: 'Alice' }],
            meta: [{ name: 'name', isPrimaryKey: false }],
        };
        executeQuery.mockResolvedValue(mockData);

        const { result } = renderHook(() => useQueryRunner(mockConnection));

        await act(async () => {
            await result.current.runQuery();
        });

        await act(async () => {
            await result.current.updateCell({ name: 'Alice' }, 'name', 'Bob');
        });

        expect(result.current.error).toBe('Cannot edit: No Primary Key found for this table.');
        expect(updateTableCell).not.toHaveBeenCalled();
    });

    it('should handle update error', async () => {
        const mockData = {
            success: true,
            results: [{ id: 1 }],
            meta: [{ name: 'id', isPrimaryKey: true, table: 'users' }],
        };
        executeQuery.mockResolvedValue(mockData);
        updateTableCell.mockRejectedValue({ response: { data: { error: 'Update failed' } } });

        const { result } = renderHook(() => useQueryRunner(mockConnection));

        await act(async () => {
            await result.current.runQuery();
        });

        await act(async () => {
            await result.current.updateCell({ id: 1 }, 'id', 2);
        });

        expect(result.current.error).toBe('Update failed');
    });

    it('should reset state', () => {
        const { result } = renderHook(() => useQueryRunner(mockConnection));

        act(() => {
            result.current.setSql('UPDATED SQL');
        });

        act(() => {
            result.current.resetState();
        });

        expect(result.current.results).toBeNull();
        expect(result.current.meta).toBeNull();
        expect(result.current.error).toBe('');
        expect(result.current.sql).toBe('UPDATED SQL');
    });

    it('should handle query success: false', async () => {
        const mockData = { success: false };
        executeQuery.mockResolvedValue(mockData);
        const { result } = renderHook(() => useQueryRunner(mockConnection));

        await act(async () => {
            await result.current.runQuery();
        });

        expect(result.current.results).toBeNull();
    });

    it('should handle generic query error (fallback message)', async () => {
        executeQuery.mockRejectedValue(new Error('Network Error'));
        const { result } = renderHook(() => useQueryRunner(mockConnection));

        await act(async () => {
            await result.current.runQuery();
        });

        expect(result.current.error).toBe('Query execution failed');
    });

    it('should handle generic update error (fallback message)', async () => {
        const mockData = {
            success: true,
            results: [{ id: 1 }],
            meta: [{ name: 'id', isPrimaryKey: true, table: 'users' }],
        };
        executeQuery.mockResolvedValue(mockData);
        updateTableCell.mockRejectedValue(new Error('Network Error'));

        const { result } = renderHook(() => useQueryRunner(mockConnection));

        await act(async () => {
            await result.current.runQuery();
        });

        await act(async () => {
            await result.current.updateCell({ id: 1 }, 'id', 2);
        });

        expect(result.current.error).toBe('Update failed');
    });
});
