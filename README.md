Cloudflare Worker – Cloudinary Image Upload & Delete
==================================================

A serverless Cloudflare Worker that handles image uploads, replacements, and deletions using Cloudinary.
Designed for mobile apps (e.g. Flutter) and frontend clients.

This project is reusable by deploying it to your own Cloudflare Worker and providing your own Cloudinary credentials via environment variables.

--------------------------------------------------
Features
--------------------------------------------------
- Upload images to Cloudinary
- Replace existing images (upload new + delete old)
- Delete images by public_id
- Secure signature generation using Cloudinary API Secret
- CORS-enabled (optimized for mobile apps)

--------------------------------------------------
Requirements
--------------------------------------------------
- Cloudflare account
- Cloudflare Workers
- Wrangler CLI
- Cloudinary account

--------------------------------------------------
Environment Variables
--------------------------------------------------
Set the following environment variables in your Cloudflare Worker:

API_KEY        = Your Cloudinary API Key

API_SECRET     = Your Cloudinary API Secret

CLOUD_NAME     = Your Cloudinary Cloud Name

API_ENV        = Environment name (e.g. production)

--------------------------------------------------
Setup Instructions
--------------------------------------------------
1. Fork or clone this repository
2. Install Wrangler CLI
   npm install -g wrangler

3. Login to Cloudflare
   wrangler login

4. Configure environment variables
   wrangler secret put API_KEY
   wrangler secret put API_SECRET
   wrangler secret put CLOUD_NAME
   wrangler secret put API_ENV

5. Deploy the Worker
   wrangler deploy

--------------------------------------------------
API Usage
--------------------------------------------------
Endpoint:
POST /

--------------------------------------------------
Upload or Replace Image
--------------------------------------------------
Request body (JSON):

{
  "action": "set",
  "fileBase64": "data:image/png;base64,...",
  "oldPublicId": "optional_existing_public_id"
}

--------------------------------------------------
Delete Image
--------------------------------------------------
Request body (JSON):

{
  "action": "delete",
  "publicId": "cloudinary_public_id"
}

--------------------------------------------------
Response Format
--------------------------------------------------
Success:
{
  "status": "success",
  "public_id": "...",
  "url": "...",
  "version": 123
}

Error:
{
  "status": "error",
  "message": "error description"
}

--------------------------------------------------
Notes
--------------------------------------------------
- Secrets are never committed to the repository
- Each user deploys this Worker under their own Cloudflare account
- Cloudinary usage is billed to the user’s own Cloudinary account

--------------------------------------------------
License
--------------------------------------------------
Add a license (MIT recommended) if you want others to freely reuse this project.
"""

path = Path("/mnt/data/README.txt")
path.write_text(content)

path
