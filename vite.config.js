import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

import loginHandler from './api/auth/login.js';
import verifyPinHandler from './api/auth/verify-pin.js';
import lockHandler from './api/auth/lock.js';
import sessionHandler from './api/auth/session.js';
import logoutHandler from './api/auth/logout.js';
import signTicketHandler from './api/tickets/sign.js';
import verifyTicketHandler from './api/tickets/verify.js';
import securityLogsHandler from './api/security/logs.js';

const API_ROUTES = {
  '/api/auth/login': loginHandler,
  '/api/auth/verify-pin': verifyPinHandler,
  '/api/auth/lock': lockHandler,
  '/api/auth/session': sessionHandler,
  '/api/auth/logout': logoutHandler,
  '/api/tickets/sign': signTicketHandler,
  '/api/tickets/verify': verifyTicketHandler,
  '/api/security/logs': securityLogsHandler,
};

function readJsonBody(req) {
  return new Promise((resolve) => {
    if (req.method === 'GET' || req.method === 'HEAD') {
      resolve({});
      return;
    }
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function localApiPlugin() {
  return {
    name: 'eventsphere-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url || '').split('?')[0];
        const handler = API_ROUTES[pathname];
        if (!handler) {
          next();
          return;
        }

        req.body = await readJsonBody(req);
        res.status = (code) => {
          res.statusCode = code;
          return res;
        };
        res.json = (data) => {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
          return res;
        };

        try {
          await handler(req, res);
        } catch (err) {
          res.status(500).json({ ok: false, message: err.message || 'Server error' });
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiPlugin()],
});
