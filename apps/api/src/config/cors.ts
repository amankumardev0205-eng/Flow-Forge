import { env } from './env.js';
import { createCorsOptions, parseAllowedOrigins } from './cors-options.js';

export { createCorsOptions, parseAllowedOrigins };
export const corsOptions = createCorsOptions(env.CLIENT_URL);
