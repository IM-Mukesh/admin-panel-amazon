import Blog from "../models/Blog";
import {
  IBlog,
  CreateBlogDto,
  UpdateBlogDto,
  PaginatedResponse,
} from "../types";
import { CustomError } from "../middleware/error.middleware";
import { deleteFromS3, isS3Url } from "../utils/s3";
import logger from "../utils/logger";

class BlogService {
  async createBlog(blogData: CreateBlogDto): Promise<IBlog> {
    try {
      const blog = new Blog(blogData);
      const savedBlog = await blog.save();
      logger.info(`Blog created successfully: ${savedBlog.id}`);
      return savedBlog;
    } catch (error) {
      logger.error("Error creating blog:", error);
      throw error;
    }
  }

  async getAllBlogs(
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedResponse<IBlog>> {
    try {
      const skip = (page - 1) * limit;

      const [blogs, totalItems] = await Promise.all([
        Blog.find().sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Blog.countDocuments(),
      ]);

      const totalPages = Math.ceil(totalItems / limit);
      const hasNextPage = page < totalPages;
      const hasPrevPage = page > 1;

      return {
        data: blogs as IBlog[],
        pagination: {
          currentPage: page,
          totalPages,
          totalItems,
          itemsPerPage: limit,
          hasNextPage,
          hasPrevPage,
        },
      };
    } catch (error) {
      logger.error("Error fetching blogs:", error);
      throw error;
    }
  }

  async getBlogById(id: string): Promise<IBlog> {
    try {
      const blog = await Blog.findById(id);

      if (!blog) {
        throw new CustomError("Blog not found", 404);
      }

      return blog;
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      logger.error("Error fetching blog by ID:", error);
      throw new CustomError("Error fetching blog", 500);
    }
  }

  async updateBlog(id: string, updateData: UpdateBlogDto): Promise<IBlog> {
    try {
      const existingBlog = await Blog.findById(id);

      if (!existingBlog) {
        throw new CustomError("Blog not found", 404);
      }

      // If updating image and old image was an S3 file, delete it
      if (
        updateData.image &&
        existingBlog.image &&
        isS3Url(existingBlog.image)
      ) {
        try {
          await deleteFromS3(existingBlog.image);
        } catch (deleteError) {
          logger.warn("Failed to delete old image from S3:", deleteError);
        }
      }

      const updatedBlog = await Blog.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      });

      if (!updatedBlog) {
        throw new CustomError("Blog not found", 404);
      }

      logger.info(`Blog updated successfully: ${updatedBlog.id}`);
      return updatedBlog;
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      logger.error("Error updating blog:", error);
      throw error;
    }
  }

  async deleteBlog(id: string): Promise<void> {
    try {
      const blog = await Blog.findById(id);

      if (!blog) {
        throw new CustomError("Blog not found", 404);
      }

      // If blog has an S3 image, delete it
      if (blog.image && isS3Url(blog.image)) {
        try {
          await deleteFromS3(blog.image);
        } catch (deleteError) {
          logger.warn("Failed to delete image from S3:", deleteError);
        }
      }

      await Blog.findByIdAndDelete(id);
      logger.info(`Blog deleted successfully: ${id}`);
    } catch (error) {
      if (error instanceof CustomError) {
        throw error;
      }
      logger.error("Error deleting blog:", error);
      throw error;
    }
  }

  async searchBlogs(
    query: string,
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedResponse<IBlog>> {
    try {
      const skip = (page - 1) * limit;

      const searchQuery = {
        $or: [
          { title: { $regex: query, $options: "i" } },
          { content: { $regex: query, $options: "i" } },
          { author: { $regex: query, $options: "i" } },
        ],
      };

      const [blogs, totalItems] = await Promise.all([
        Blog.find(searchQuery)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Blog.countDocuments(searchQuery),
      ]);

      const totalPages = Math.ceil(totalItems / limit);
      const hasNextPage = page < totalPages;
      const hasPrevPage = page > 1;

      return {
        data: blogs as IBlog[],
        pagination: {
          currentPage: page,
          totalPages,
          totalItems,
          itemsPerPage: limit,
          hasNextPage,
          hasPrevPage,
        },
      };
    } catch (error) {
      logger.error("Error searching blogs:", error);
      throw error;
    }
  }
}

export default new BlogService();
