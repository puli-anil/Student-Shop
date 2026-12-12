const http = require('http');
const fs = require('fs');
const path = require('path');

function loadEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;

  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const [key, ...valueParts] = trimmed.split('=');
      const k = key.trim();
      const val = valueParts.join('=').trim().replace(/^["']|["']$/g, '');
      if (process.env[k] === undefined) {
        process.env[k] = val;
      }
    }
  });
}
loadEnv();

const PORT = Number(process.env.PORT) || 5173;
const ROOT_DIR = path.resolve(__dirname);

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.js': 'text/javascript; charset=UTF-8',
  '.jsx': 'text/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=UTF-8',
  '.txt': 'text/plain; charset=UTF-8'
};

const API_ROUTES = {
  '/api/auth': require('./api/auth.js'),
  '/api/upload': require('./api/upload.js'),
  '/api/listings': require('./api/listings.js'),
  '/api/messages': require('./api/messages.js'),
  '/api/profile': require('./api/profile.js'),
  '/api/admin': require('./api/admin.js')
};

const BLOCKED_PREFIXES = [
  '/.env',
  '/.git',
  '/api/',
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/supabase_schema.sql',
  '/checkdatabase.js',
  '/vercel.json'
];

function createServer() {
  return http.createServer(async (req, res) => {
    let urlPath = '/';
    try {
      urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    } catch {
      urlPath = '/';
    }

    // Route Vercel-compatible /api/* handlers
    if (urlPath === '/api' || urlPath.startsWith('/api/')) {
      const handler = API_ROUTES[urlPath];
      if (!handler) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        return res.end(JSON.stringify({ success: false, error: 'API endpoint not found.' }));
      }
      try {
        return await handler(req, res);
      } catch (err) {
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ success: false, error: 'Internal server error.' }));
        }
        return;
      }
    }

    // Block direct HTTP access to server code, schema, and secrets
    const lowerPath = urlPath.toLowerCase();
    if (BLOCKED_PREFIXES.some(prefix => lowerPath === prefix || lowerPath.startsWith(prefix))) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=UTF-8' });
      return res.end('Not Found');
    }

    // Resolve static path safely inside workspace root
    const relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    let filePath = path.resolve(ROOT_DIR, relPath);
    if (filePath !== ROOT_DIR && !filePath.startsWith(ROOT_DIR + path.sep)) {
      filePath = path.join(ROOT_DIR, 'index.html');
    }

    let ext = path.extname(filePath);
    if (!ext) {
      filePath = path.join(ROOT_DIR, 'index.html');
      ext = '.html';
    }

    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, content) => {
      if (err) {
        if (err.code === 'ENOENT' && ext === '.html') {
          res.writeHead(404);
          return res.end('index.html missing');
        }
        if (err.code === 'ENOENT') {
          return fs.readFile(path.join(ROOT_DIR, 'index.html'), (indexErr, indexContent) => {
            if (indexErr) {
              res.writeHead(500);
              return res.end(`Server Error: ${indexErr.code}`);
            }
            res.writeHead(200, {
              'Content-Type': 'text/html; charset=UTF-8',
              'Cache-Control': 'no-store'
            });
            res.end(indexContent);
          });
        }
        res.writeHead(500);
        return res.end(`Server Error: ${err.code}`);
      }

      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-store'
      });
      res.end(content);
    });
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, () => {
    console.log(`\n🎓 Student Shop server running at http://localhost:${PORT}/`);
    console.log(`🛡️ Super Admin & API endpoints mounted at /api/*`);
  });
}

module.exports = { createServer };
