import { Router } from "express";
import blogController from "../controllers/blog.controller";
import upload from "../utils/s3";
import {
  validate,
  createBlogSchema,
  updateBlogSchema,
  paginationSchema,
} from "../middleware/validation.middleware";

const router = Router();

// Create blog with optional image upload
router.post(
  "/",
  upload.single("image"),
  validate(createBlogSchema),
  blogController.createBlog
);

// Get all blogs with pagination
router.get(
  "/",
  validate(paginationSchema, "query"),
  blogController.getAllBlogs
);

// Search blogs
router.get("/search", blogController.searchBlogs);

// Get single blog by ID
router.get("/:id", blogController.getBlogById);

// Update blog with optional image upload
router.put(
  "/:id",
  upload.single("image"),
  validate(updateBlogSchema),
  blogController.updateBlog
);

// Delete blog
router.delete("/:id", blogController.deleteBlog);

// ✅ FIX: export router properly
export default router;
