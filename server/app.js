const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const errorHandler = require('./middlewares/errorHandler');
const logger = require('./utils/logger');

const app = express();

const cookieParser = require('cookie-parser');

// Middleware
app.use(helmet());
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));

// Routes
const authRoutes = require('./routes/authRoutes');
const connectionRoutes = require('./routes/connectionRoutes');
const queryRoutes = require('./routes/queryRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/connections', connectionRoutes);
app.use('/api/query', queryRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'MySQL Access API is running' });
});

// Error Handler
app.use(errorHandler);

module.exports = app;
