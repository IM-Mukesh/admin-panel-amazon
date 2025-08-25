import { Request } from "express";
import { Document } from "mongoose";

export interface IBlog extends Document {
  title: string;
  content: string;
  image?: string;
  author: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateBlogDto {
  title: string;
  content: string;
  image?: string;
  author: string;
}

export interface UpdateBlogDto {
  title?: string;
  content?: string;
  image?: string;
  author?: string;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface MulterRequest extends Request {
  file?: Express.MulterS3.File;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}
