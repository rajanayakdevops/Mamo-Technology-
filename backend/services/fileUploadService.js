// ─────────────────────────────────────────────
// backend/services/fileUploadService.js
//
// Handles file uploads to Supabase Storage for expense attachments
// ─────────────────────────────────────────────
import { supabase } from "./supabaseService.js";
import crypto from "crypto";
import path from "path";

const BUCKET_NAME = "expense-attachments";

/**
 * Upload a file to Supabase Storage
 * @param {Buffer|string} fileData - File content (base64 string or Buffer)
 * @param {string} fileName - Original filename
 * @param {string} mimeType - File MIME type
 * @param {string} userId - User ID for folder organization
 * @param {string} expenseId - Expense ID for subfolder organization
 * @returns {Promise<{url: string, path: string}>}
 */
export async function uploadExpenseFile(fileData, fileName, mimeType, userId, expenseId) {
  try {
    // Ensure bucket exists (create if it doesn't)
    await ensureBucketExists();

    // Generate a unique filename to prevent collisions
    const ext = path.extname(fileName) || "";
    const nameWithoutExt = path.basename(fileName, ext);
    const hash = crypto.randomBytes(8).toString("hex");
    const uniqueFileName = `${nameWithoutExt}_${hash}${ext}`;

    // Organize files: userId/expenseId/filename
    const storagePath = `${userId}/${expenseId}/${uniqueFileName}`;

    // Convert base64 to buffer if needed
    let buffer = fileData;
    if (typeof fileData === "string") {
      // Remove data URL prefix if present
      const base64Data = fileData.includes(",")
        ? fileData.split(",")[1]
        : fileData;
      buffer = Buffer.from(base64Data, "base64");
    }

    // Upload to Supabase Storage
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storagePath, buffer, {
        contentType: mimeType,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      console.error("[File Upload] Supabase storage error:", error);
      throw new Error(`Upload failed: ${error.message}`);
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(storagePath);

    return {
      url: urlData.publicUrl,
      path: storagePath,
    };
  } catch (err) {
    console.error("[File Upload] Error:", err);
    throw err;
  }
}

/**
 * Delete a file from Supabase Storage
 * @param {string} storagePath - Path to file in storage
 * @returns {Promise<void>}
 */
export async function deleteExpenseFile(storagePath) {
  try {
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([storagePath]);

    if (error) {
      console.error("[File Delete] Supabase storage error:", error);
      throw new Error(`Delete failed: ${error.message}`);
    }

    console.log("[File Delete] Successfully deleted:", storagePath);
  } catch (err) {
    console.error("[File Delete] Error:", err);
    throw err;
  }
}

/**
 * Ensure the storage bucket exists
 * @returns {Promise<void>}
 */
async function ensureBucketExists() {
  try {
    // Check if bucket exists
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();

    if (listError) {
      console.warn("[Storage] Could not list buckets:", listError.message);
      return; // Continue anyway, upload will fail if bucket doesn't exist
    }

    const bucketExists = buckets.some((b) => b.name === BUCKET_NAME);

    if (!bucketExists) {
      console.log("[Storage] Creating bucket:", BUCKET_NAME);
      const { error: createError } = await supabase.storage.createBucket(BUCKET_NAME, {
        public: false, // Private bucket - files accessed via signed URLs
        fileSizeLimit: 10485760, // 10MB max per file
        allowedMimeTypes: [
          "image/jpeg",
          "image/png",
          "image/gif",
          "image/webp",
          "application/pdf",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "application/vnd.ms-excel",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "text/plain",
          "text/csv",
        ],
      });

      if (createError) {
        console.error("[Storage] Failed to create bucket:", createError);
      } else {
        console.log("[Storage] Bucket created successfully");
      }
    }
  } catch (err) {
    console.error("[Storage] Error ensuring bucket exists:", err);
  }
}

/**
 * Get file size from base64 string
 * @param {string} base64 - Base64 encoded file
 * @returns {number} - Size in bytes
 */
export function getBase64FileSize(base64) {
  const base64Data = base64.includes(",") ? base64.split(",")[1] : base64;
  // Each base64 character represents 6 bits, padding characters represent 0 bits
  const padding = (base64Data.match(/=/g) || []).length;
  return (base64Data.length * 3) / 4 - padding;
}

/**
 * Validate file type
 * @param {string} mimeType - MIME type to validate
 * @returns {boolean}
 */
export function isValidFileType(mimeType) {
  const allowedTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/gif",
    "image/webp",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain",
    "text/csv",
  ];
  return allowedTypes.includes(mimeType);
}

export default {
  uploadExpenseFile,
  deleteExpenseFile,
  getBase64FileSize,
  isValidFileType,
};
