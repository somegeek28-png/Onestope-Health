import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { config } from './config.js';
import { migrate } from './db/schema.js';
import { errorHandler, notFoundHandler } from './middleware/handlers.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { authRouter } from './routes/auth.routes.js';
import { patientRouter } from './routes/patient.routes.js';
import { doctorRouter } from './routes/doctor.routes.js';
import { pharmacistRouter } from './routes/pharmacist.routes.js';
import { adminRouter } from './routes/admin.routes.js';
import { consentRouter } from './routes/consent.routes.js';
import { aiRouter } from './routes/ai.routes.js';
import { filesRouter } from './routes/files.routes.js';
import { publicRouter } from './routes/public.routes.js';
import { notificationsRouter } from './routes/notifications.routes.js';

migrate();

const app = express();

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
if (config.env !== 'test') app.use(morgan(config.env === 'development' ? 'dev' : 'combined'));
app.use('/api', apiLimiter());

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'onestop-health-api', time: new Date().toISOString() }));

app.use('/api/auth', authRouter);
app.use('/api/patient', patientRouter);
app.use('/api/doctor', doctorRouter);
app.use('/api/pharmacist', pharmacistRouter);
app.use('/api/admin', adminRouter);
app.use('/api/consent', consentRouter);
app.use('/api/ai', aiRouter);
app.use('/api/files', filesRouter);
app.use('/api/public', publicRouter);
app.use('/api/notifications', notificationsRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`ONESTOP HEALTH API running on http://localhost:${config.port}`);
});
