import { Request, Response, NextFunction } from 'express';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {

  console.error(' [ERROR LOG]:', err);

  const statusCode = err.statusCode || 500;

  const message = statusCode === 500 ? 'Internal server error' : err.message;

  return res.status(statusCode).json({
    status: 'error',
    message: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};