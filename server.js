const http = require('http');
const fs = require('fs');
const path = require('path');

// Load environment variables from .env
function loadEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;

  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const [key, ...valueParts] = trimmed.split('=');
      const val = valueParts.join('=').trim().replace(/^["']|["']$/g, '');
      process.env[key.trim()] = val;
    }
  });
}
loadEnv();

const PORT = process.env.PORT || 5173;
const ROOT_DIR = path.resolve(__dirname);

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.js': 'text/javascript; charset=UTF-8',
  '.jsx': 'text/javascript; charset=UTF-8',
  '.ts': 'text/javascript; charset=UTF-8',
  '.tsx': 'text/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const sendEmailOtpHandler = require('./api/send-email-otp.js');
const verifyEmailOtpHandler = require('./api/verify-email-otp.js');

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    return res.end();
  }

  // API endpoints (shared directly with Vercel serverless handlers)
  if (req.url.startsWith('/api/send-email-otp')) {
    return sendEmailOtpHandler(req, res);
  }
  if (req.url.startsWith('/api/verify-email-otp')) {
    return verifyEmailOtpHandler(req, res);
  }

  // Resolve static path safely within project root
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.resolve(ROOT_DIR, urlPath === '/' ? 'index.html' : `.${urlPath}`);
  if (!filePath.startsWith(ROOT_DIR)) {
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

server.listen(PORT, () => {
  console.log(`\n🎓 Student Shop server running at http://localhost:${PORT}/`);
  console.log(`📧 Gmail SMTP OTP Service Ready.`);
});
