import Joi from "joi";
import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../types";

// Blog validation schemas
export const createBlogSchema = Joi.object({
  title: Joi.string().min(3).max(200).required().messages({
    "string.min": "Title must be at least 3 characters long",
    "string.max": "Title cannot exceed 200 characters",
    "any.required": "Title is required",
  }),
  content: Joi.string().min(10).required().messages({
    "string.min": "Content must be at least 10 characters long",
    "any.required": "Content is required",
  }),
  image: Joi.string().uri().optional().messages({
    "string.uri": "Image must be a valid URL",
  }),
  author: Joi.string().min(2).max(100).required().messages({
    "string.min": "Author name must be at least 2 characters long",
    "string.max": "Author name cannot exceed 100 characters",
    "any.required": "Author is required",
  }),
});

export const updateBlogSchema = Joi.object({
  title: Joi.string().min(3).max(200).optional().messages({
    "string.min": "Title must be at least 3 characters long",
    "string.max": "Title cannot exceed 200 characters",
  }),
  content: Joi.string().min(10).optional().messages({
    "string.min": "Content must be at least 10 characters long",
  }),
  image: Joi.string().uri().optional().messages({
    "string.uri": "Image must be a valid URL",
  }),
  author: Joi.string().min(2).max(100).optional().messages({
    "string.min": "Author name must be at least 2 characters long",
    "string.max": "Author name cannot exceed 100 characters",
  }),
});

export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
});

// Generic validation middleware
export const validate = (
  schema: Joi.ObjectSchema,
  property: "body" | "query" = "body"
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errorMessage = error.details
        .map((detail) => detail.message)
        .join(", ");
      const response: ApiResponse = {
        success: false,
        message: "Validation error",
        error: errorMessage,
      };
      return res.status(400).json(response);
    }

    req[property] = value;
    next();
  };
};
