// =============================================================
// lib/storage.js: photo storage.
//
// S3_BUCKET set     -> photos are saved in a PRIVATE Amazon S3 bucket and
//                      shown with short-lived pre-signed URLs.
// S3_BUCKET not set -> photos are checked but not saved (local / Part A);
//                      the report page shows a placeholder box.
//
// No access keys in the code or in .env.local: on EC2 the AWS SDK gets
// temporary credentials from the IAM Role attached to the instance.
// =============================================================
import crypto from "node:crypto";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const BUCKET = process.env.S3_BUCKET;
const URL_TTL_SECONDS = 300; // a photo link works for 5 minutes

let client;
function s3() {
  client ??= new S3Client({ region: process.env.AWS_REGION });
  return client;
}

// Saves a photo and returns its key, e.g. "reports/3f2a...e1.jpg".
// The file name is random (crypto.randomUUID), never the user's file name.
export async function uploadPhoto(buffer, ext, contentType) {
  const key = `reports/${crypto.randomUUID()}.${ext}`;

  if (BUCKET) {
    await s3().send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      })
    );
  }

  return key;
}

// Returns a URL the browser can use to show the photo, or null.
export async function getPhotoUrl(key) {
  if (!key || !BUCKET) return null; // no real photo: the page shows a placeholder box

  // The bucket stays private. A pre-signed URL gives temporary access to one photo.
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: BUCKET, Key: key }), { expiresIn: URL_TTL_SECONDS });
}
