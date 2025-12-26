import { render, screen, fireEvent } from '@testing-library/react';
import Dashboard from '../../pages/Dashboard';
import { useAuth } from '../../context/AuthContext';
import { useQueryRunner } from '../../hooks/useQueryRunner';
import { vi } from 'vitest';

vi.mock('../../context/AuthContext');
vi.mock('../../hooks/useQueryRunner');

vi.mock('../../components/Sidebar', () => ({
    default: ({ onSelect }) => (
        <div data-testid="sidebar">
            <button onClick={() => onSelect({ id: 1, name: 'Test DB' })}>Select DB</button>
        </div>
    )
}));

vi.mock('../../components/QueryEditor', () => ({
    default: ({ onRun, onChange }) => (
        <div data-testid="query-editor">
            <button onClick={onRun}>Run Query</button>
            <input onChange={(e) => onChange(e.target.value)} placeholder="Type SQL" />
        </div>
    )
}));

vi.mock('../../components/ResultsTable', () => ({
    default: ({ results }) => (
        <div data-testid="results-table">
            {results ? `Results: ${results.length}` : 'No Results'}
        </div>
    )
}));

describe('Dashboard', () => {
    const mockLogout = vi.fn();
    const mockRunQuery = vi.fn();
    const mockResetState = vi.fn();
    const mockSetSql = vi.fn();
    const mockUpdateCell = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();

        useAuth.mockReturnValue({
            user: { username: 'testuser' },
            logout: mockLogout
        });

        useQueryRunner.mockReturnValue({
            sql: 'SELECT *',
            setSql: mockSetSql,
            results: [],
            meta: [],
            loading: false,
            error: '',
            runQuery: mockRunQuery,
            updateCell: mockUpdateCell,
            resetState: mockResetState
        });
    });

    it('renders welcome screen initially', () => {
        render(<Dashboard />);
        expect(screen.getByText('Welcome, testuser')).toBeInTheDocument();
        expect(screen.queryByTestId('query-editor')).not.toBeInTheDocument();
    });

    it('handles connection selection', () => {
        render(<Dashboard />);
        fireEvent.click(screen.getByText('Select DB'));
        expect(mockResetState).toHaveBeenCalled();
        expect(screen.getByText('Querying: Test DB')).toBeInTheDocument();
        expect(screen.getByTestId('query-editor')).toBeInTheDocument();
    });

    it('handles logout', () => {
        render(<Dashboard />);
        fireEvent.click(screen.getByText('Logout'));
        expect(mockLogout).toHaveBeenCalled();
    });

    it('runs query', () => {
        render(<Dashboard />);
        fireEvent.click(screen.getByText('Select DB'));

        const runButton = screen.getByText('Run');
        fireEvent.click(runButton);

        expect(mockRunQuery).toHaveBeenCalled();
    });

    it('displays loading spinner and hides Run text in header', () => {
        useQueryRunner.mockReturnValue({
            ...useQueryRunner(),
            loading: true,
        });

        render(<Dashboard />);
        fireEvent.click(screen.getByText('Select DB'));

        expect(screen.getByText('Run Query')).toBeInTheDocument();
        expect(screen.queryByText(/^Run$/)).not.toBeInTheDocument();

        const spinner = document.querySelector('.spinner-border');
        expect(spinner).toBeInTheDocument();
    });

    it('displays error message', () => {
        useQueryRunner.mockReturnValue({
            ...useQueryRunner(),
            error: 'Some SQL Error',
        });
        render(<Dashboard />);
        fireEvent.click(screen.getByText('Select DB'));
        expect(screen.getByText('Some SQL Error')).toBeInTheDocument();
    });

    it('toggles mobile sidebar', async () => {
        render(<Dashboard />);
        expect(screen.getByText('Select a connection from the sidebar', { exact: false })).toBeInTheDocument();

        const mobileNewBtn = screen.getByText('New Connection');
        fireEvent.click(mobileNewBtn);
        expect(screen.getByText('Connections')).toBeInTheDocument();

        const closeBtn = screen.getByLabelText('Close');
        fireEvent.click(closeBtn);
    });

    it('toggles mobile navbar button', async () => {
        render(<Dashboard />);
        const navToggle = screen.getByLabelText('Toggle sidebar');
        fireEvent.click(navToggle);
        expect(screen.getByText('Connections')).toBeInTheDocument();
    });
});
