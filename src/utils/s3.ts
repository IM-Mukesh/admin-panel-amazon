import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import multer from "multer";
import multerS3 from "multer-s3";
import { Request } from "express";
import logger from "./logger";

// Configure AWS S3 Client (v3)
const s3Client = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
  },
});

// Multer configuration for S3 upload
const upload = multer({
  storage: multerS3({
    s3: s3Client,
    bucket: process.env.S3_BUCKET_NAME || "default-bucket",
    acl: "public-read",
    key: function (req: Request, file: Express.Multer.File, cb: Function) {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const fileName = `blog-images/${uniqueSuffix}-${file.originalname}`;
      cb(null, fileName);
    },
    contentType: multerS3.AUTO_CONTENT_TYPE,
  }),
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || "5242880"), // 5MB default
  },
  fileFilter: (req: Request, file: Express.Multer.File, cb: Function) => {
    const allowedTypes = process.env.ALLOWED_FILE_TYPES?.split(",") || [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} is not allowed`), false);
    }
  },
});

// Function to delete file from S3
export const deleteFromS3 = async (fileUrl: string): Promise<void> => {
  try {
    const bucketName = process.env.S3_BUCKET_NAME || "default-bucket";
    const key = fileUrl.split(`${bucketName}/`)[1];

    if (!key) {
      throw new Error("Invalid S3 URL format");
    }

    const command = new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    });

    await s3Client.send(command);
    logger.info(`File deleted from S3: ${key}`);
  } catch (error) {
    logger.error("Error deleting file from S3:", error);
    throw error;
  }
};

// Function to check if URL is an S3 URL
export const isS3Url = (url: string): boolean => {
  const bucketName = process.env.S3_BUCKET_NAME;
  return bucketName ? url.includes(bucketName) : false;
};

export default upload;
