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
app.use(express.urlencoded({ extended: true })); // Parse form-encoded data

// API proxy base URL
const API_BASE = process.env.API_BASE || "http://localhost:8001";
console.log(`🚀 Backoffice proxy server starting on port ${PORT}`);
console.log(`📡 Proxying API calls to: ${API_BASE}`);

/**
 * Generic proxy middleware to forward requests to backend
 */
const proxyRequest = async (req, res, basePath = '/api') => {
  try {
    const apiPath = req.path; // This includes the leading /
    const queryString = Object.keys(req.query).length > 0 
      ? '?' + new URLSearchParams(req.query).toString()
      : '';
    
    // Build target URL with the basePath
    const targetUrl = `${API_BASE}${basePath}${apiPath}${queryString}`;
    
    console.log(`📡 ${req.method} ${req.url} → ${targetUrl}`);
    
    // Forward the request
    const options = {
      method: req.method,
      headers: {}
    };
    
    // Preserve original Content-Type, default to application/json
    if (req.headers['content-type']) {
      options.headers['Content-Type'] = req.headers['content-type'];
    } else {
      options.headers['Content-Type'] = 'application/json';
    }
    
    options.headers['Accept'] = 'application/json';
    
    // Forward authorization headers if present
    if (req.headers.authorization) {
      options.headers.authorization = req.headers.authorization;
    }
    
    // Add body for POST/PUT/PATCH requests
    let body = null;
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
      // If the content is form-encoded, send it as-is; otherwise JSON-stringify
      if (req.headers['content-type'] === 'application/x-www-form-urlencoded') {
        // For form data, we need to reconstruct the query string from req.body
        body = new URLSearchParams(req.body).toString();
      } else {
        body = JSON.stringify(req.body);
      }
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
};

/**
 * Proxy endpoint for API requests (adds /api prefix)
 * Routes: /api/suppliers, /api/telemetry/events, etc.
 */
app.use('/api', (req, res) => proxyRequest(req, res, '/api'));

/**
 * Proxy endpoint for auth requests (no /api prefix, auth is at root)
 * Routes: /auth/login, /auth/register, etc.
 */
app.use('/auth', (req, res) => proxyRequest(req, res, '/auth'));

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
