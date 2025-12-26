import { render, screen, fireEvent } from '@testing-library/react';
import ResultsTable from '../../components/ResultsTable';
import { vi } from 'vitest';

describe('ResultsTable', () => {
    it('renders no results message', () => {
        render(<ResultsTable results={[]} meta={[]} />);
        expect(screen.getByText('No results to display.')).toBeInTheDocument();
    });

    it('renders table headers and data without meta', () => {
        const results = [{ id: 1, name: 'Alice' }];
        render(<ResultsTable results={results} />);

        expect(screen.getByText('id')).toBeInTheDocument();
        expect(screen.getByText('name')).toBeInTheDocument();
        expect(screen.getByText('Alice')).toBeInTheDocument();
    });

    it('renders object fallback if not array', () => {
        render(<ResultsTable results={{ error: 'some error' }} />);
        expect(screen.getByText(/\"error\": \"some error\"/)).toBeInTheDocument();
    });

    it('handles pagination navigation (Lines 98-102)', () => {
        const results = Array.from({ length: 150 }, (_, i) => ({ id: i + 1, name: `User ${i + 1}` }));
        render(<ResultsTable results={results} meta={[{ name: 'id' }, { name: 'name' }]} />);

        expect(screen.getByText('User 1')).toBeInTheDocument();
        expect(screen.queryByText('User 51')).not.toBeInTheDocument();

        const nextBtn = screen.getByText('›');
        fireEvent.click(nextBtn);
        expect(screen.getByText('User 51')).toBeInTheDocument();

        fireEvent.click(nextBtn);
        expect(screen.getByText('User 101')).toBeInTheDocument();

        const prevBtn = screen.getByText('‹');
        fireEvent.click(prevBtn);
        expect(screen.getByText('User 51')).toBeInTheDocument();

        const lastBtn = screen.getByText('»');
        fireEvent.click(lastBtn);
        expect(screen.getByText('User 101')).toBeInTheDocument();

        const firstBtn = screen.getByText('«');
        fireEvent.click(firstBtn);
        expect(screen.getByText('User 1')).toBeInTheDocument();
    });

    it('handles inline editing', () => {
        const onUpdateCell = vi.fn();
        const results = [{ id: 1, name: 'Alice' }];
        render(<ResultsTable results={results} meta={[{ name: 'id' }, { name: 'name' }]} onUpdateCell={onUpdateCell} />);

        const cell = screen.getByText('Alice');
        fireEvent.doubleClick(cell);

        const input = screen.getByDisplayValue('Alice');
        fireEvent.change(input, { target: { value: 'Alice Edited' } });
        fireEvent.blur(input);

        expect(onUpdateCell).toHaveBeenCalledWith(results[0], 'name', 'Alice Edited');
    });

    it('does not save if value unchanged', () => {
        const onUpdateCell = vi.fn();
        const results = [{ id: 1, name: 'Alice' }];
        render(<ResultsTable results={results} meta={[{ name: 'id' }, { name: 'name' }]} onUpdateCell={onUpdateCell} />);

        const cell = screen.getByText('Alice');
        fireEvent.doubleClick(cell);
        const input = screen.getByDisplayValue('Alice');
        fireEvent.blur(input);
        expect(onUpdateCell).not.toHaveBeenCalled();
    });

    it('renders NULL value correctly', () => {
        const results = [{ id: 1, name: null }];
        render(<ResultsTable results={results} meta={[{ name: 'id' }, { name: 'name' }]} />);
        expect(screen.getByText('NULL')).toBeInTheDocument();
    });

    it('cancels editing on Escape', () => {
        const onUpdateCell = vi.fn();
        const results = [{ id: 1, name: 'Alice' }];
        render(<ResultsTable results={results} meta={[{ name: 'id' }, { name: 'name' }]} onUpdateCell={onUpdateCell} />);

        const cell = screen.getByText('Alice');
        fireEvent.doubleClick(cell);
        const input = screen.getByDisplayValue('Alice');
        fireEvent.keyDown(input, { key: 'Escape', code: 'Escape' });

        expect(screen.queryByDisplayValue('Alice')).not.toBeInTheDocument();
        expect(onUpdateCell).not.toHaveBeenCalled();
    });

    it('saves on Enter', () => {
        const onUpdateCell = vi.fn();
        const results = [{ id: 1, name: 'Alice' }];
        render(<ResultsTable results={results} meta={[{ name: 'id' }, { name: 'name' }]} onUpdateCell={onUpdateCell} />);

        const cell = screen.getByText('Alice');
        fireEvent.doubleClick(cell);
        const input = screen.getByDisplayValue('Alice');
        fireEvent.change(input, { target: { value: 'Bob' } });
        fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

        expect(onUpdateCell).toHaveBeenCalledWith(results[0], 'name', 'Bob');
    });

    it('ignores random key press', () => {
        const onUpdateCell = vi.fn();
        const results = [{ id: 1, name: 'Alice' }];
        render(<ResultsTable results={results} meta={[{ name: 'id' }, { name: 'name' }]} onUpdateCell={onUpdateCell} />);

        const cell = screen.getByText('Alice');
        fireEvent.doubleClick(cell);
        const input = screen.getByDisplayValue('Alice');
        fireEvent.keyDown(input, { key: 'a', code: 'KeyA' });

        expect(screen.getByDisplayValue('Alice')).toBeInTheDocument();
        expect(onUpdateCell).not.toHaveBeenCalled();
    });
});
