import { NextFunction, Request, Response } from "express";
import { ZodError, ZodSchema } from "zod";

export const validate = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error: any) {
      if (error instanceof ZodError) {
        const formattedMessages = error.errors.map((err) => ({
          path: err.path.join("."),
          message: err.message,
        }));

        const validationError = new Error("Validation failed") as any;
        validationError.statusCode = 400;
        validationError.details = formattedMessages;

        return next(validationError);
      }

      next(error);
    }
  };
};
