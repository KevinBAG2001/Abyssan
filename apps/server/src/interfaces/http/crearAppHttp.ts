import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { gitRouter } from './routes/GitRoutes.js';
import { authRouter } from './routes/AuthForjasRoutes.js';
import { forjasRouter } from './routes/ForjasRoutes.js';
import { sesionRouter } from './routes/SesionRoutes.js';
import { authForjasController } from './controllers/AuthForjasController.js';
import { middlewareTokenInstancia } from './middlewareToken.js';
import { middlewareOrigenMutacion } from './middlewareOrigen.js';
import { middlewareLimiteTasa } from '../../infrastructure/seguridad/limiteTasa.js';
import { origenDePeticionPermitido } from '../../infrastructure/seguridad/origenesPermitidos.js';
import { responderFallo } from './respuestaApi.js';

export const LIMITE_CUERPO_JSON = '1mb';

export const POLITICA_CSP_API =
  "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

export function middlewareCabecerasSeguridad(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Content-Security-Policy', POLITICA_CSP_API);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
}

type ErrorParserHttp = Error & {
  status?: number;
  statusCode?: number;
  type?: string;
};

export function middlewareErrorJson(
  err: ErrorParserHttp,
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  if (err.type === 'entity.too.large' || err.status === 413 || err.statusCode === 413) {
    responderFallo(res, `El cuerpo JSON excede el límite permitido (${LIMITE_CUERPO_JSON})`, 413);
    return;
  }
  if (err.type === 'entity.parse.failed' || err.status === 400) {
    responderFallo(res, 'El cuerpo JSON no es válido', 400);
    return;
  }
  next(err);
}

export function crearAppHttp() {
  const app = express();

  app.use(middlewareCabecerasSeguridad);
  app.use(
    cors({
      origin(origin, callback) {
        if (origenDePeticionPermitido(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: LIMITE_CUERPO_JSON }));
  app.use(middlewareErrorJson);
  app.use('/api', middlewareLimiteTasa);
  app.use('/api', middlewareOrigenMutacion);

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      producto: 'Abyssan',
      architecture: 'Domain-Driven Design (DDD)',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/auth/callback', (req, res) => authForjasController.callback(req, res));
  app.use('/api', sesionRouter);
  app.use('/api', middlewareTokenInstancia);
  app.use('/api/auth', authRouter);
  app.use('/api/git', gitRouter);
  app.use('/api/forjas', forjasRouter);

  return app;
}
