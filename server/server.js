const app = require('./app');
const logger = require('./utils/logger');
const process = require('process');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    logger.info(`Server running on port ${PORT}`);
});

server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
        logger.error(`Port ${PORT} is already in use. The server might already be running.`);
        process.exit(1);
    } else {
        logger.error('Server failed to start:', error);
        process.exit(1);
    }
});
