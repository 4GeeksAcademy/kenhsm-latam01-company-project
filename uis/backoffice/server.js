/**
 * Express server for Backoffice with API proxy capability
 * 
 * This server:
 * 1. Serves static files (HTML, CSS, JS)
 * 2. Acts as a proxy for API calls to the suppliers API
 * 3. Handles CORS transparently
 */

import express from 'express';
import fetch from 'node-fetch';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
const PORT = 3001;

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
app.use(express.json());
app.use(express.static(__dirname)); // Serve static files from current directory

// API proxy base URL
const API_BASE = process.env.API_BASE || "http://localhost:8001";
console.log(`🚀 Backoffice proxy server starting on port ${PORT}`);
console.log(`📡 Proxying API calls to: ${API_BASE}`);

/**
 * Proxy endpoint for all API requests
 * Routes: /api/suppliers, /api/telemetry/events, etc.
 */
app.use('/api', async (req, res, next) => {
  try {
    // Extract the API path (everything after /api) including query parameters
    const apiPath = req.path; // This includes the leading /
    const queryString = Object.keys(req.query).length > 0 
      ? '?' + new URLSearchParams(req.query).toString()
      : '';
    // Need to add /api prefix since the backend has all routes under /api
    const targetUrl = `${API_BASE}/api${apiPath}${queryString}`;
    
    console.log(`📡 ${req.method} ${req.url} → ${targetUrl}`);
    
    // Forward the request
    const options = {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    };
    
    // Add body for POST/PUT/PATCH requests
    let body = null;
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
      body = JSON.stringify(req.body);
      options.body = body;
    }
    
    const response = await fetch(targetUrl, options);
    const data = await response.text();
    
    // Forward response status and headers
    res.status(response.status);
    res.setHeader('Content-Type', 'application/json');
    
    console.log(`✅ ${response.status} - ${apiPath}${queryString}`);
    res.send(data);
  } catch (error) {
    console.error(`❌ Proxy error:`, error.message);
    res.status(502).json({ error: "Bad Gateway", details: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backoffice proxy is running' });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n✅ Backoffice running at:`);
  console.log(`   Local:     http://localhost:${PORT}`);
  console.log(`   Codespaces: https://didactic-winner-q7w6r4q44j5g29p74-${PORT}.app.github.dev\n`);
});

// Error handling
process.on('error', (err) => {
  console.error('Server error:', err);
  process.exit(1);
});
