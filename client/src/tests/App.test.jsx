import { render } from '@testing-library/react';
import App from '../App';
import { vi } from 'vitest';

describe('App Component', () => {
    test('renders without crashing', () => {
        const { container } = render(<App />);
        expect(container).toBeDefined();
    });
});
