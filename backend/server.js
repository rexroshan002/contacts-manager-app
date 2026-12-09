require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const contactsRoutes = require('./routes/contacts.routes');

const app = express();
const PORT = process.env.PORT || 3000;

// Configure helmet without strict CSP that blocks Google Fonts in iframe preview
app.use(helmet({
  contentSecurityPolicy: false
}));
app.use(cors());
app.use(express.json());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false
});
app.use(limiter);

// API routes
app.use('/contacts', contactsRoutes);

// Static frontend serving
const frontendPath = path.join(__dirname, '../frontend');
app.use(express.static(frontendPath));

// Fallback to frontend index.html for SPA/client routes
app.use((req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Listen on 0.0.0.0:3000
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
});

module.exports = { app, server };