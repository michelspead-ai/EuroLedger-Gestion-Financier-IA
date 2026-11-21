import { onRequest } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';
import { createApiExpressApp } from '../server/apiApp.ts';

setGlobalOptions({
  region: 'europe-west1',
  maxInstances: 20,
});

const apiApp = createApiExpressApp();

export const api = onRequest(
  {
    region: 'europe-west1',
    cors: true,
    timeoutSeconds: 60,
    memory: '512MiB',
  },
  apiApp,
);
