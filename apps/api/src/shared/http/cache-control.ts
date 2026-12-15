import type { Response } from 'express';

export function setNoStoreHeader(res: Response): void {
  res.setHeader('Cache-Control', 'no-store');
}
