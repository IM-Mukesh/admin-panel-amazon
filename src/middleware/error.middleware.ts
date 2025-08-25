import { Request, Response, NextFunction } from "express";
import { Error as MongooseError } from "mongoose";
import logger from "../utils/logger";
import { ApiResponse } from "../types";

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

// Custom error class
export class CustomError extends Error implements AppError {
  public statusCode: number;
  public isOperational: boolean;

  constructor(
    message: string,
    statusCode: number = 500,
    isOperational: boolean = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Async error handler wrapper
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Error handling middleware
export const errorHandler = (
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let customError = { ...error };
  customError.message = error.message;

  // Log error
  logger.error({
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
  });

  // Mongoose bad ObjectId
  if (error.name === "CastError") {
    const message = "Invalid resource ID format";
    customError = new CustomError(message, 400);
  }

  // Mongoose duplicate key
  if ((error as any).code === 11000) {
    const message = "Duplicate field value entered";
    customError = new CustomError(message, 400);
  }

  // Mongoose validation error
  if (error.name === "ValidationError") {
    const message = Object.values(
      (error as MongooseError.ValidationError).errors
    )
      .map((val) => val.message)
      .join(", ");
    customError = new CustomError(message, 400);
  }

  // Multer file upload errors
  if (
    error.message?.includes("File type") &&
    error.message?.includes("not allowed")
  ) {
    customError = new CustomError(
      "Invalid file type. Only JPEG, PNG, and WebP images are allowed.",
      400
    );
  }

  if (error.message?.includes("File too large")) {
    customError = new CustomError(
      "File size too large. Maximum size is 5MB.",
      400
    );
  }

  const response: ApiResponse = {
    success: false,
    message: customError.message || "Server Error",
    ...(process.env.NODE_ENV === "development" && { stack: error.stack }),
  };

  res.status(customError.statusCode || 500).json(response);
};

// 404 handler
export const notFound = (req: Request, res: Response): void => {
  const response: ApiResponse = {
    success: false,
    message: `Route ${req.originalUrl} not found`,
  };
  res.status(404).json(response);
};
