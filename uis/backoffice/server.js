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
app.use(express.static(__dirname)); // Serve static files from current directory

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
    console.log(`   Content-Type received: ${req.headers['content-type']}`);
    
    // Forward the request
    const options = {
      method: req.method,
      headers: {}
    };
    
    // Preserve original Content-Type
    if (req.headers['content-type']) {
      options.headers['Content-Type'] = req.headers['content-type'];
    }
    
    options.headers['Accept'] = 'application/json';
    
    // Forward authorization headers if present
    if (req.headers.authorization) {
      options.headers.authorization = req.headers.authorization;
    }
    
    // Add body for POST/PUT/PATCH requests
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
      // Send body as-is from the original request if available
      // If body is already parsed by express, convert back to string appropriately
      if (req.body && typeof req.body === 'string') {
        options.body = req.body;
        console.log(`   📝 String body: ${req.body.substring(0, 100)}`);
      } else if (req.body && req.headers['content-type']?.includes('application/x-www-form-urlencoded')) {
        // Convert parsed form data back to URL encoded string
        const params = new URLSearchParams(req.body);
        options.body = params.toString();
        console.log(`   📝 Form body reconstructed: ${options.body.substring(0, 100)}`);
      } else if (req.body) {
        // For JSON, stringify it
        options.body = JSON.stringify(req.body);
        console.log(`   📝 JSON body: ${options.body.substring(0, 100)}`);
      }
    }
    
    console.log(`   🔗 Headers: ${JSON.stringify(options.headers)}`);
    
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
 * Proxy endpoint for API requests
 * Routes: /api/suppliers, /api/telemetry/events, /api/incidents, etc.
 * Note: req.path will NOT include the /api prefix since Express strips it
 */
app.use('/api', (req, res) => {
  // For /api routes, we need to add /api back since Express stripped it
  proxyRequest(req, res, '/api');
});

/**
 * Proxy endpoint for auth requests (auth is at /auth root on backend)
 * Routes: /auth/login, /auth/register, etc.
 */
app.use('/auth', (req, res) => {
  // For /auth routes, no /api prefix needed
  proxyRequest(req, res, '/auth');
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
