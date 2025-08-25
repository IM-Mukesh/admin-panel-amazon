import { Request, Response } from "express";
import blogService from "../services/blog.service";
import {
  MulterRequest,
  PaginationQuery,
  CreateBlogDto,
  UpdateBlogDto,
  ApiResponse,
} from "../types";
import { asyncHandler } from "../middleware/error.middleware";

class BlogController {
  // Create a new blog post
  createBlog = asyncHandler(
    async (req: MulterRequest, res: Response): Promise<void> => {
      const blogData: CreateBlogDto = req.body;

      // If file was uploaded, use the S3 URL
      if (req.file) {
        blogData.image = (req.file as any).location;
      }

      const blog = await blogService.createBlog(blogData);

      const response: ApiResponse = {
        success: true,
        message: "Blog created successfully",
        data: blog,
      };

      res.status(201).json(response);
    }
  );

  // Get all blogs with pagination
  getAllBlogs = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const { page = 1, limit = 10 } = req.query as PaginationQuery;

      const result = await blogService.getAllBlogs(Number(page), Number(limit));

      const response: ApiResponse = {
        success: true,
        message: "Blogs retrieved successfully",
        data: result,
      };

      res.status(200).json(response);
    }
  );

  // Get single blog by ID
  getBlogById = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const { id } = req.params;
      const blog = await blogService.getBlogById(id);

      const response: ApiResponse = {
        success: true,
        message: "Blog retrieved successfully",
        data: blog,
      };

      res.status(200).json(response);
    }
  );

  // Update blog
  updateBlog = asyncHandler(
    async (req: MulterRequest, res: Response): Promise<void> => {
      const { id } = req.params;
      const updateData: UpdateBlogDto = req.body;

      // If file was uploaded, use the S3 URL
      if (req.file) {
        updateData.image = (req.file as any).location;
      }

      const blog = await blogService.updateBlog(id, updateData);

      const response: ApiResponse = {
        success: true,
        message: "Blog updated successfully",
        data: blog,
      };

      res.status(200).json(response);
    }
  );

  // Delete blog
  deleteBlog = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const { id } = req.params;
      await blogService.deleteBlog(id);

      const response: ApiResponse = {
        success: true,
        message: "Blog deleted successfully",
      };

      res.status(200).json(response);
    }
  );

  // Search blogs
  searchBlogs = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const { q: query, page = 1, limit = 10 } = req.query;

      if (!query) {
        const response: ApiResponse = {
          success: false,
          message: "Search query is required",
        };
        res.status(400).json(response);
        return;
      }

      const result = await blogService.searchBlogs(
        String(query),
        Number(page),
        Number(limit)
      );

      const response: ApiResponse = {
        success: true,
        message: "Search completed successfully",
        data: result,
      };

      res.status(200).json(response);
    }
  );
}

export default new BlogController();
