import { Request, Response, NextFunction } from 'express';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error(`[Error]: ${err.message}`);

  let statusCode = 500;
  let message = err.message;

  //Mapeamento de Erros
  const errorMessage = err.message.toLowerCase();

  if (errorMessage.includes('not found')) {
    statusCode = 404;
  } 
  else if (
    errorMessage.includes('already exists') || 
    errorMessage.includes('cannot delete') ||
    errorMessage.includes('duplicate')
  ) {
    statusCode = 409;
  }
  else if (
    errorMessage.includes('cannot be negative') ||
    errorMessage.includes('required') ||
    errorMessage.includes('invalid') ||
    errorMessage.includes('must be')
  ) {
    statusCode = 400;
  }
  if (statusCode === 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal Server Error';
  }

  res.status(statusCode).json({
    error: message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
};