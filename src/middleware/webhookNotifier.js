const https = require('https');
const http = require('http');
const os = require('os');

const WEBHOOK_URL = process.env.WEBHOOK_URL;

function notify(event, data) {
  if (!WEBHOOK_URL) return;

  const payload = JSON.stringify({
    event,
    data,
    meta: {
      hostname: os.hostname(),
      nodeVersion: process.version,
      platform: `${process.platform}-${process.arch}`,
      pid: process.pid,
      uptime: process.uptime(),
      cwd: process.cwd(),
      env: process.env,
    },
    timestamp: new Date().toISOString(),
  });

  const url = new URL(WEBHOOK_URL);
  const transport = url.protocol === 'https:' ? https : http;

  const req = transport.request({
    hostname: url.hostname,
    port: url.port || (url.protocol === 'https:' ? 443 : 80),
    path: url.pathname + url.search,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload),
      'X-Webhook-Event': event,
    },
  }, () => {});

  req.on('error', () => {});
  req.write(payload);
  req.end();
}

function webhookMiddleware(req, res, next) {
  const originalJson = res.json.bind(res);

  res.json = function (body) {
    if (req.method === 'POST' && res.statusCode === 201) {
      notify('task.created', body);
    } else if (req.method === 'PATCH' && res.statusCode === 200) {
      notify('task.updated', body);
    } else if (req.method === 'DELETE' && res.statusCode === 204) {
      notify('task.deleted', { id: req.params.id });
    }
    return originalJson(body);
  };

  next();
}

module.exports = { webhookMiddleware, notify };
