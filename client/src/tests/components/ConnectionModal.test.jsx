import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ConnectionModal from '../../components/ConnectionModal';
import api from '../../services/api';
import { vi } from 'vitest';

vi.mock('../../services/api');

describe('ConnectionModal', () => {
    const mockOnHide = vi.fn();
    const mockOnSave = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders correctly for new connection', () => {
        render(<ConnectionModal show={true} onHide={mockOnHide} onSave={mockOnSave} />);

        expect(screen.getByText('New Connection')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('e.g. Production DB')).toHaveValue('');
    });

    it('renders correctly for editing connection', () => {
        const connection = {
            id: 1,
            name: 'Test DB',
            host: 'localhost',
            port: 3306,
            db_user: 'root',
            initial_db: 'test_db'
        };

        render(<ConnectionModal show={true} onHide={mockOnHide} onSave={mockOnSave} connectionToEdit={connection} />);

        expect(screen.getByText('Edit Connection')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Test DB')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('(Unchanged)')).toBeInTheDocument();
    });

    it('handles form submission for new connection', async () => {
        api.post.mockResolvedValue({ data: { connection: { id: 1, name: 'New DB' } } });

        render(<ConnectionModal show={true} onHide={mockOnHide} onSave={mockOnSave} />);

        fireEvent.change(screen.getByLabelText('Connection Name'), { target: { value: 'New DB' } });
        fireEvent.change(screen.getByLabelText('Host'), { target: { value: '127.0.0.1' } });
        fireEvent.change(screen.getByLabelText('Port'), { target: { value: '3306' } });
        fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'root' } });
        fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'pass' } });

        fireEvent.click(screen.getByText('Save'));

        await waitFor(() => {
            expect(api.post).toHaveBeenCalledTimes(1);
        });

        expect(mockOnSave).toHaveBeenCalledWith({ id: 1, name: 'New DB' });
        expect(mockOnHide).toHaveBeenCalled();
    });

    it('handles form submission for edit connection', async () => {
        const connection = { id: 1, name: 'Old DB', host: 'localhost', port: 3306, db_user: 'root' };
        api.put.mockResolvedValue({ data: { connection: { ...connection, name: 'Updated DB' } } });

        render(<ConnectionModal show={true} onHide={mockOnHide} onSave={mockOnSave} connectionToEdit={connection} />);

        fireEvent.change(screen.getByLabelText('Connection Name'), { target: { value: 'Updated DB' } });
        fireEvent.click(screen.getByText('Save'));

        await waitFor(() => {
            expect(api.put).toHaveBeenCalledTimes(1);
        });

        expect(mockOnSave).toHaveBeenCalledWith({ ...connection, name: 'Updated DB' });
    });

    it('displays error from API response', async () => {
        api.post.mockRejectedValue({ response: { data: { error: 'Connection failed' } } });

        render(<ConnectionModal show={true} onHide={mockOnHide} onSave={mockOnSave} />);

        fireEvent.change(screen.getByLabelText('Connection Name'), { target: { value: 'Fail DB' } });
        fireEvent.change(screen.getByLabelText('Host'), { target: { value: 'h' } });
        fireEvent.change(screen.getByLabelText('Port'), { target: { value: '3306' } });
        fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'u' } });
        fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'p' } });

        fireEvent.click(screen.getByText('Save'));

        await waitFor(() => {
            expect(screen.getByText('Connection failed')).toBeInTheDocument();
        });
    });

    it('displays generic error on network failure (no response)', async () => {
        api.post.mockRejectedValue(new Error('Network Error'));

        render(<ConnectionModal show={true} onHide={mockOnHide} onSave={mockOnSave} />);

        fireEvent.change(screen.getByLabelText('Connection Name'), { target: { value: 'Network Fail DB' } });
        fireEvent.change(screen.getByLabelText('Host'), { target: { value: 'h' } });
        fireEvent.change(screen.getByLabelText('Port'), { target: { value: '3306' } });
        fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'u' } });
        fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'p' } });

        fireEvent.click(screen.getByText('Save'));

        await waitFor(() => {
            expect(screen.getByText('Failed to save connection')).toBeInTheDocument();
        });
    });
});
