import { render, screen, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { vi } from 'vitest';

vi.mock('../../services/api');

const TestComponent = () => {
    const { user, login, logout, loading } = useAuth();
    if (loading) return <div>Loading...</div>;
    return (
        <div>
            <div data-testid="user">{user ? user.username : 'No User'}</div>
            <button onClick={() => login('test', 'password')}>Login</button>
            <button onClick={logout}>Logout</button>
        </div>
    );
};

describe('AuthContext', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        localStorage.clear();
    });

    it('should initialize from localStorage', async () => {
        localStorage.setItem('user', JSON.stringify({ username: 'storedUser' }));

        render(
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        );

        expect(screen.getByTestId('user')).toHaveTextContent('storedUser');
    });

    it('should handle successful login', async () => {
        api.post.mockResolvedValue({ data: { success: true, user: { username: 'newUser' } } });

        render(
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        );

        expect(screen.getByTestId('user')).toHaveTextContent('No User');

        await act(async () => {
            screen.getByText('Login').click();
        });

        await waitFor(() => {
            expect(screen.getByTestId('user')).toHaveTextContent('newUser');
        });
        expect(localStorage.getItem('user')).toContain('newUser');
    });

    it('should handle failed login', async () => {
        api.post.mockResolvedValue({ data: { success: false } });

        render(
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        );

        await act(async () => {
            screen.getByText('Login').click();
        });

        expect(screen.getByTestId('user')).toHaveTextContent('No User');
    });

    it('should handle logout', async () => {
        localStorage.setItem('user', JSON.stringify({ username: 'storedUser' }));
        api.post.mockResolvedValue({});

        render(
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        );

        expect(screen.getByTestId('user')).toHaveTextContent('storedUser');

        await act(async () => {
            screen.getByText('Logout').click();
        });

        expect(api.post).toHaveBeenCalledWith('/auth/logout');
        expect(screen.getByTestId('user')).toHaveTextContent('No User');
        expect(localStorage.getItem('user')).toBeNull();
    });

    it('should handle logout error gracefully', async () => {
        localStorage.setItem('user', JSON.stringify({ username: 'storedUser' }));
        api.post.mockRejectedValue(new Error('Logout failed'));
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

        render(
            <AuthProvider>
                <TestComponent />
            </AuthProvider>
        );

        await act(async () => {
            screen.getByText('Logout').click();
        });

        expect(screen.getByTestId('user')).toHaveTextContent('No User');
        consoleSpy.mockRestore();
    });
});
