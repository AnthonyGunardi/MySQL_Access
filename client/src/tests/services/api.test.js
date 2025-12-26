import { vi } from 'vitest';
import api from '../../services/api';

vi.mock('axios', () => {
    const instance = {
        interceptors: {
            response: {
                use: vi.fn(),
            },
        },
        post: vi.fn(),
        get: vi.fn(),
        create: vi.fn(() => instance),
    };
    return {
        default: {
            create: vi.fn(() => instance),
        },
    };
});

describe('API Service', () => {
    it('should set up response interceptor', async () => {
        expect(api.interceptors.response.use).toHaveBeenCalled();
    });

    it('should handle response success', () => {
        const [successHandler] = api.interceptors.response.use.mock.calls[0];
        const response = { data: 'test' };
        expect(successHandler(response)).toBe(response);
    });

    it('should handle response error', async () => {
        const [_, errorHandler] = api.interceptors.response.use.mock.calls[0];
        const error = { response: { status: 400 } };

        await expect(errorHandler(error)).rejects.toBe(error);
    });

    it('should handle 401 error', async () => {
        const [_, errorHandler] = api.interceptors.response.use.mock.calls[0];
        const error = { response: { status: 401 } };

        await expect(errorHandler(error)).rejects.toBe(error);
    });
});
