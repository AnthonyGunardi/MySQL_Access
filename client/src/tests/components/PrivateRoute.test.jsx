import { render, screen } from '@testing-library/react';
import PrivateRoute from '../../components/PrivateRoute';
import { vi } from 'vitest';
import { useAuth } from '../../context/AuthContext';
import { BrowserRouter } from 'react-router-dom';

vi.mock('../../context/AuthContext', () => ({
    useAuth: vi.fn(),
}));

describe('PrivateRoute', () => {
    const TestComponent = () => <div>Protected Content</div>;

    it('renders loading state', () => {
        useAuth.mockReturnValue({ loading: true, user: null });
        render(
            <BrowserRouter>
                <PrivateRoute><TestComponent /></PrivateRoute>
            </BrowserRouter>
        );
        expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    it('renders children if authenticated', () => {
        useAuth.mockReturnValue({ loading: false, user: { name: 'User' } });
        render(
            <BrowserRouter>
                <PrivateRoute><TestComponent /></PrivateRoute>
            </BrowserRouter>
        );
        expect(screen.getByText('Protected Content')).toBeInTheDocument();
    });
});
