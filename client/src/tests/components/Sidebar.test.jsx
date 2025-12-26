import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import Sidebar from '../../components/Sidebar';
import api from '../../services/api';
import { vi } from 'vitest';

vi.mock('../../services/api');
vi.mock('../../components/ConnectionModal', () => ({
    default: ({ show, onSave, onHide, connectionToEdit }) => show ? (
        <div>
            Mock Connection Modal
            <button onClick={() => onSave(connectionToEdit ? { ...connectionToEdit, name: 'Updated DB' } : { id: 99, name: 'New DB' })}>
                Simulate Save
            </button>
            <button onClick={onHide}>Close Modal</button>
        </div>
    ) : null
}));
vi.mock('../../components/TableStructureModal', () => ({
    default: ({ show, onHide }) => show ? (
        <div>
            Mock Table Structure
            <button onClick={onHide}>Close Structure</button>
        </div>
    ) : null
}));

// Mock window.confirm
const confirmSpy = vi.spyOn(window, 'confirm');
// Mock window.alert
const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => { });

describe('Sidebar', () => {
    const mockOnSelect = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        confirmSpy.mockReturnValue(true);
    });

    it('fetches and displays connections', async () => {
        api.get.mockResolvedValueOnce({ data: { connections: [{ id: 1, name: 'Production DB' }] } });
        render(<Sidebar onSelect={mockOnSelect} activeId={null} />);
        await waitFor(() => {
            expect(screen.getByText('Production DB')).toBeInTheDocument();
        });
    });

    it('handles failure fetching connections (Line 38)', async () => {
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
        api.get.mockRejectedValue(new Error('Connection Fetch Failed'));

        render(<Sidebar onSelect={mockOnSelect} activeId={null} />);

        await waitFor(() => {
            expect(console.error).toHaveBeenCalledWith('Failed to fetch connections', expect.anything());
        });
        consoleSpy.mockRestore();
    });

    it('fetches tables for active connection (success and failure)', async () => {
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

        api.get.mockImplementation((url) => {
            if (url === '/connections') return Promise.resolve({ data: { connections: [{ id: 1, name: 'DB 1' }] } });
            if (url.includes('/query/tables?connectionId=1')) return Promise.resolve({ data: { tables: ['users'] } });
            if (url.includes('/query/tables?connectionId=2')) return Promise.reject(new Error('Fetch Tables Failed'));
            return Promise.reject(new Error('not found'));
        });

        const { rerender } = render(<Sidebar onSelect={mockOnSelect} activeId={1} />);
        await waitFor(() => expect(screen.getByText('users')).toBeInTheDocument());

        rerender(<Sidebar onSelect={mockOnSelect} activeId={2} />);

        await waitFor(() => {
            expect(console.error).toHaveBeenCalledWith('Failed to fetch tables', expect.anything());
        });

        consoleSpy.mockRestore();
    });

    it('clears tables when no activeId', async () => {
        api.get.mockImplementation((url) => {
            if (url === '/connections') return Promise.resolve({ data: { connections: [{ id: 1, name: 'DB 1' }] } });
            if (url.includes('/query/tables?connectionId=1')) return Promise.resolve({ data: { tables: ['users'] } });
            return Promise.reject(new Error('not found'));
        });

        const { rerender } = render(<Sidebar onSelect={mockOnSelect} activeId={1} />);
        await waitFor(() => expect(screen.getByText('users')).toBeInTheDocument());

        rerender(<Sidebar onSelect={mockOnSelect} activeId={null} />);
        await waitFor(() => {
            expect(screen.queryByText('users')).not.toBeInTheDocument();
        });
    });

    it('handles connection selection (Lines 143-151)', async () => {
        api.get.mockResolvedValue({ data: { connections: [{ id: 1, name: 'Selectable DB' }] } });
        render(<Sidebar onSelect={mockOnSelect} activeId={null} />);
        await waitFor(() => screen.getByText('Selectable DB'));

        fireEvent.click(screen.getByText('Selectable DB'));
        expect(mockOnSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 1, name: 'Selectable DB' }));
    });

    it('handles edit connection (Lines 59, 78-80)', async () => {
        api.get.mockResolvedValue({ data: { connections: [{ id: 1, name: 'Original DB' }] } });
        render(<Sidebar onSelect={mockOnSelect} activeId={null} />);
        await waitFor(() => screen.getByText('Original DB'));

        const btn = screen.getByTestId('edit-btn-1');
        fireEvent.click(btn);

        expect(screen.getByText('Mock Connection Modal')).toBeInTheDocument();

        fireEvent.click(screen.getByText('Simulate Save'));

        await waitFor(() => {
            expect(screen.getByText('Updated DB')).toBeInTheDocument();
        });
    });

    it('adds new connection (Line 61)', async () => {
        api.get.mockResolvedValue({ data: { connections: [] } });
        render(<Sidebar onSelect={mockOnSelect} activeId={null} />);
        await waitFor(() => expect(screen.getByText('No connections saved.')).toBeInTheDocument());

        fireEvent.click(document.querySelector('.btn-outline-primary'));
        fireEvent.click(screen.getByText('Simulate Save'));
        await waitFor(() => {
            expect(screen.getByText('New DB')).toBeInTheDocument();
        });
    });

    it('cancels delete when confirm is denied (Line 67)', async () => {
        confirmSpy.mockReturnValue(false);
        api.get.mockResolvedValue({ data: { connections: [{ id: 1, name: 'Keep Me' }] } });
        render(<Sidebar onSelect={mockOnSelect} activeId={null} />);
        await waitFor(() => screen.getByText('Keep Me'));

        const deleteBtn = screen.getByTestId('delete-btn-1');
        fireEvent.click(deleteBtn);

        expect(window.confirm).toHaveBeenCalled();
        expect(screen.getByText('Keep Me')).toBeInTheDocument();
        expect(api.delete).not.toHaveBeenCalled();
    });

    it('calls onSelect(null) when deleting active connection (Line 71)', async () => {
        api.get.mockImplementation((url) => {
            if (url === '/connections') return Promise.resolve({ data: { connections: [{ id: 1, name: 'Active Conn' }] } });
            if (url.includes('/query/tables')) return Promise.resolve({ data: { tables: [] } });
            return Promise.reject(new Error('not found'));
        });
        api.delete.mockResolvedValue({});
        render(<Sidebar onSelect={mockOnSelect} activeId={1} />);
        await waitFor(() => screen.getByText('Active Conn'));

        const deleteBtn = screen.getByTestId('delete-btn-1');
        fireEvent.click(deleteBtn);

        await waitFor(() => {
            expect(mockOnSelect).toHaveBeenCalledWith(null);
        });
    });

    it('cancels truncate when confirm is denied (Line 105)', async () => {
        api.get.mockImplementation((url) => {
            if (url.includes('/connections')) return Promise.resolve({ data: { connections: [{ id: 1, name: 'DB 1' }] } });
            if (url.includes('/query/tables')) return Promise.resolve({ data: { tables: ['keep_table'] } });
            return Promise.reject(new Error('not found'));
        });

        render(<Sidebar onSelect={mockOnSelect} activeId={1} />);
        await waitFor(() => screen.getByText('keep_table'));

        confirmSpy.mockReturnValue(false);
        const toggle = document.querySelector('.dropdown-toggle');
        fireEvent.click(toggle);
        fireEvent.click(screen.getByText('Truncate'));

        expect(window.confirm).toHaveBeenCalled();
        expect(api.post).not.toHaveBeenCalled();
    });

    it('cancels drop when confirm is denied (Line 116)', async () => {
        api.get.mockImplementation((url) => {
            if (url.includes('/connections')) return Promise.resolve({ data: { connections: [{ id: 1, name: 'DB 1' }] } });
            if (url.includes('/query/tables')) return Promise.resolve({ data: { tables: ['keep_table'] } });
            return Promise.reject(new Error('not found'));
        });

        render(<Sidebar onSelect={mockOnSelect} activeId={1} />);
        await waitFor(() => screen.getByText('keep_table'));

        confirmSpy.mockReturnValue(false);
        const toggle = document.querySelector('.dropdown-toggle');
        fireEvent.click(toggle);
        fireEvent.click(screen.getByText('Drop'));

        expect(window.confirm).toHaveBeenCalled();
        expect(api.post).not.toHaveBeenCalled();
    });

    it('handles drop success (Lines 116-117)', async () => {
        api.get.mockImplementation((url) => {
            if (url.includes('/connections')) return Promise.resolve({ data: { connections: [{ id: 1, name: 'DB 1' }] } });
            if (url.includes('/query/tables')) return Promise.resolve({ data: { tables: ['droppable_table'] } });
            return Promise.resolve({ data: {} });
        });
        api.post.mockResolvedValue({ data: { success: true } });

        render(<Sidebar onSelect={mockOnSelect} activeId={1} />);
        await waitFor(() => screen.getByText('droppable_table'));

        const toggle = document.querySelector('.dropdown-toggle');
        fireEvent.click(toggle);
        fireEvent.click(screen.getByText('Drop'));

        expect(window.confirm).toHaveBeenCalled();
        expect(api.post).toHaveBeenCalledWith('/query/drop', expect.anything());

        await waitFor(() => {
            expect(window.alert).toHaveBeenCalledWith("Table 'droppable_table' dropped successfully.");
        });
    });

    it('handles failures in context menu actions', async () => {
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
        api.get.mockImplementation((url) => {
            if (url.includes('/connections')) return Promise.resolve({ data: { connections: [{ id: 1, name: 'Active DB' }] } });
            if (url.includes('/query/tables')) return Promise.resolve({ data: { tables: ['users'] } });
            if (url.includes('/query/structure')) return Promise.reject(new Error('Structure Failed'));
            return Promise.reject(new Error('not found'));
        });

        render(<Sidebar onSelect={mockOnSelect} activeId={1} />);
        await waitFor(() => expect(screen.getByText('users')).toBeInTheDocument());

        const toggle = document.querySelector('.dropdown-toggle');

        fireEvent.click(toggle);
        fireEvent.click(screen.getByText('Structure'));
        await waitFor(() => expect(console.error).toHaveBeenCalledWith('Failed to fetch structure', expect.anything()));

        api.post.mockRejectedValueOnce(new Error('Truncate Failed'));
        fireEvent.click(toggle);
        fireEvent.click(screen.getByText('Truncate'));
        await waitFor(() => expect(console.error).toHaveBeenCalledWith('Failed to truncate table', expect.anything()));

        api.post.mockRejectedValueOnce(new Error('Drop Failed'));
        fireEvent.click(toggle);
        fireEvent.click(screen.getByText('Drop'));
        await waitFor(() => expect(console.error).toHaveBeenCalledWith('Failed to drop table', expect.anything()));

        consoleSpy.mockRestore();
    });

    it('handles delete connection', async () => {
        api.get.mockResolvedValue({ data: { connections: [{ id: 1, name: 'Delete Me' }] } });
        api.delete.mockResolvedValue({});
        render(<Sidebar onSelect={mockOnSelect} activeId={null} />);
        await waitFor(() => screen.getByText('Delete Me'));

        const deleteBtn = screen.getByTestId('delete-btn-1');
        fireEvent.click(deleteBtn);

        expect(window.confirm).toHaveBeenCalled();
        expect(api.delete).toHaveBeenCalledWith('/connections/1');
        await waitFor(() => {
            expect(screen.queryByText('Delete Me')).not.toBeInTheDocument();
        });
    });

    it('handles delete failure (Line 73)', async () => {
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
        api.get.mockResolvedValue({ data: { connections: [{ id: 1, name: 'Delete Fail DB' }] } });
        api.delete.mockRejectedValue(new Error('Delete Failed'));

        render(<Sidebar onSelect={mockOnSelect} activeId={null} />);
        await waitFor(() => screen.getByText('Delete Fail DB'));

        const deleteBtn = screen.getByTestId('delete-btn-1');
        fireEvent.click(deleteBtn);

        await waitFor(() => {
            expect(console.error).toHaveBeenCalledWith('Failed to delete connection', expect.anything());
        });
        consoleSpy.mockRestore();
    });

    it('handles truncate success (Line 105)', async () => {
        api.get.mockImplementation((url) => {
            if (url.includes('/connections')) return Promise.resolve({ data: { connections: [{ id: 1, name: 'Active DB' }] } });
            if (url.includes('/query/tables')) return Promise.resolve({ data: { tables: ['trunc_table'] } });
            return Promise.reject(new Error('not found'));
        });
        api.post.mockResolvedValue({});

        render(<Sidebar onSelect={mockOnSelect} activeId={1} />);
        await waitFor(() => expect(screen.getByText('trunc_table')).toBeInTheDocument());

        const toggle = document.querySelector('.dropdown-toggle');
        fireEvent.click(toggle);
        fireEvent.click(screen.getByText('Truncate'));

        expect(window.confirm).toHaveBeenCalled();
        expect(api.post).toHaveBeenCalledWith('/query/truncate', { connectionId: 1, tableName: 'trunc_table' });

        await waitFor(() => {
            expect(window.alert).toHaveBeenCalledWith("Table 'trunc_table' truncated successfully.");
        });
    });

    it('handles structure view success (Lines 92-94)', async () => {
        api.get.mockImplementation((url) => {
            if (url.includes('/connections')) return Promise.resolve({ data: { connections: [{ id: 1, name: 'Active DB' }] } });
            if (url.includes('/query/tables')) return Promise.resolve({ data: { tables: ['view_table'] } });
            if (url.includes('/query/structure')) return Promise.resolve({ data: { structure: [{ field: 'id', type: 'int' }] } });
            return Promise.reject(new Error('not found'));
        });

        render(<Sidebar onSelect={mockOnSelect} activeId={1} />);
        await waitFor(() => expect(screen.getByText('view_table')).toBeInTheDocument());

        const toggle = document.querySelector('.dropdown-toggle');
        fireEvent.click(toggle);
        fireEvent.click(screen.getByText('Structure'));

        await waitFor(() => {
            expect(screen.getByText('Mock Table Structure')).toBeInTheDocument();
        });

        fireEvent.click(screen.getByText('Close Structure'));
        await waitFor(() => {
            expect(screen.queryByText('Mock Table Structure')).not.toBeInTheDocument();
        });
    });

    it('displays No tables when table list is empty (Line 181)', async () => {
        api.get.mockImplementation((url) => {
            if (url.includes('/connections')) return Promise.resolve({ data: { connections: [{ id: 1, name: 'Empty DB' }] } });
            if (url.includes('/query/tables')) return Promise.resolve({ data: { tables: [] } });
            return Promise.reject(new Error('not found'));
        });

        render(<Sidebar onSelect={mockOnSelect} activeId={1} />);
        await waitFor(() => {
            expect(screen.getByText('No tables found')).toBeInTheDocument();
        });
    });
});
