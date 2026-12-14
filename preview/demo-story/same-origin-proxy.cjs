// Serves the local app and API on one origin (http://localhost:8088), like nginx does in docker-compose.
// The customer portal only works same-origin. Local demo use only.
const http = require('http');
const net = require('net');
const API = { host: '127.0.0.1', port: 3001 }, WEB = { host: '127.0.0.1', port: 3000 };
const target = (url) => (/^\/(api|rt|hooks|p\/[^/]+\/api)\//.test(url) ? API : WEB);

const server = http.createServer((req, res) => {
  const t = target(req.url);
  // The dev frontend only accepts its own host name; the API needs the browser's real Host to check origins.
  const headers = t === WEB ? { ...req.headers, host: 'localhost:3000' } : req.headers;
  const up = http.request({ ...t, path: req.url, method: req.method, headers }, (r) => {
    res.writeHead(r.statusCode, r.headers); r.pipe(res);
  });
  up.on('error', (e) => { res.writeHead(502); res.end('proxy: ' + e.message); });
  req.pipe(up);
});
// WebSocket upgrades (vite HMR, realtime)
server.on('upgrade', (req, socket, head) => {
  const t = target(req.url);
  const up = net.connect(t.port, t.host, () => {
    up.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n` +
      Object.entries(req.headers).map(([k, v]) => `${k}: ${v}`).join('\r\n') + '\r\n\r\n');
    up.write(head); up.pipe(socket); socket.pipe(up);
  });
  up.on('error', () => socket.destroy()); socket.on('error', () => up.destroy());
});
server.listen(8088, '127.0.0.1', () => console.log('same-origin proxy on http://localhost:8088'));

// The same routing over TLS on 8443, for a capture browser that maps the app's public hostname to this
// machine (--host-resolver-rules) with a local self-signed certificate. Staff sign-in only accepts the
// app's own origin, so captures run at https://lydiacrm.duckdns.org without ever contacting the real site.
const fs = require('fs');
const https = require('https');
const tls = https.createServer({ key: fs.readFileSync(__dirname + '/demo-tls.key'), cert: fs.readFileSync(__dirname + '/demo-tls.crt') },
  (req, res) => server.emit('request', req, res));
tls.on('upgrade', (req, socket, head) => server.emit('upgrade', req, socket, head));
tls.listen(8443, '127.0.0.1', () => console.log('same-origin proxy on https://127.0.0.1:8443'));
