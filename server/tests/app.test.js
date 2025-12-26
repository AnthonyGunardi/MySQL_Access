const request = require('supertest');
const app = require('../app');

describe('App', () => {
    it('should return 200 OK on root route', async () => {
        const res = await request(app).get('/');
        expect(res.statusCode).toEqual(200);
        expect(res.body).toHaveProperty('message', 'MySQL Access API is running');
    });

    it('should have health check or 404 handler', async () => {
        const res = await request(app).get('/unknown-route');
        // Assuming errorHandler catches it or express default 404
        expect(res.statusCode).not.toEqual(500);
    });
});
