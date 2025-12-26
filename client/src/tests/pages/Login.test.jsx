import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Login from '../../pages/Login';
import { vi } from 'vitest';

const mockLogin = vi.fn();
const mockNavigate = vi.fn();

vi.mock('../../context/AuthContext', () => ({
    useAuth: () => ({
        login: mockLogin,
    }),
}));

vi.mock('react-router-dom', () => ({
    useNavigate: () => mockNavigate,
}));

describe('Login Component', () => {
    beforeEach(() => {
        mockLogin.mockClear();
        mockNavigate.mockClear();
    });

    test('renders login form', () => {
        render(<Login />);
        expect(screen.getByText('Welcome Back')).toBeInTheDocument();
        expect(screen.getByLabelText('USERNAME')).toBeInTheDocument();
        expect(screen.getByLabelText('PASSWORD')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    });

    test('allows user to type username and password', () => {
        render(<Login />);
        const usernameInput = screen.getByLabelText('USERNAME');
        const passwordInput = screen.getByLabelText('PASSWORD');

        fireEvent.change(usernameInput, { target: { value: 'testuser' } });
        fireEvent.change(passwordInput, { target: { value: 'password123' } });

        expect(usernameInput.value).toBe('testuser');
        expect(passwordInput.value).toBe('password123');
    });

    test('calls login and navigates on success', async () => {
        mockLogin.mockResolvedValue(true);
        render(<Login />);

        const usernameInput = screen.getByLabelText('USERNAME');
        const passwordInput = screen.getByLabelText('PASSWORD');
        const submitButton = screen.getByRole('button', { name: 'Sign In' });

        fireEvent.change(usernameInput, { target: { value: 'testuser' } });
        fireEvent.change(passwordInput, { target: { value: 'password123' } });
        fireEvent.click(submitButton);

        expect(submitButton).toBeDisabled();
        expect(submitButton).toHaveTextContent('Signing In...');

        await waitFor(() => {
            expect(mockLogin).toHaveBeenCalledWith('testuser', 'password123');
            expect(mockNavigate).toHaveBeenCalledWith('/');
        });
    });

    test('shows error message on failure', async () => {
        mockLogin.mockResolvedValue(false);
        render(<Login />);

        const usernameInput = screen.getByLabelText('USERNAME');
        const passwordInput = screen.getByLabelText('PASSWORD');
        const submitButton = screen.getByRole('button', { name: 'Sign In' });

        fireEvent.change(usernameInput, { target: { value: 'testuser' } });
        fireEvent.change(passwordInput, { target: { value: 'wrongpass' } });
        fireEvent.click(submitButton);

        await waitFor(() => {
            expect(mockLogin).toHaveBeenCalledWith('testuser', 'wrongpass');
            expect(screen.getByText('Invalid username or password.')).toBeInTheDocument();
            expect(mockNavigate).not.toHaveBeenCalled();
        });
    });
});
