export interface Env {
  API_KEY: string
  API_SECRET: string
  API_ENV: string
  CLOUD_NAME: string
}

// ----------------------
// Response Types
// ----------------------
interface CloudinaryUploadResponse {
  public_id: string
  secure_url: string
  version: number
  error?: { message: string }
}

interface CloudinaryDeleteResponse {
  result: string
  error?: { message: string }
}

// ----------------------
// CORS Headers (optimized for Flutter mobile apps)
// ----------------------
const corsHeaders = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS, GET',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
}

// ----------------------
// Helper: Web Crypto SHA1
// ----------------------
async function sha1(message: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(message)
  const hashBuffer = await crypto.subtle.digest("SHA-1", data)
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("")
}

// ----------------------
// Generate Cloudinary signature
// ----------------------
async function generateSignature(params: Record<string, any>, apiSecret: string): Promise<string> {
  const sorted = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join("&")

  return sha1(sorted + apiSecret)
}

// ----------------------
// Delete image
// ----------------------
export async function deleteImage(env: Env, publicId: string) {
  try {
    const timestamp = Math.floor(Date.now() / 1000)
    const params = { public_id: publicId, timestamp }
    const signature = await generateSignature(params, env.API_SECRET)

    const body = new URLSearchParams()
    body.append("public_id", publicId)
    body.append("api_key", env.API_KEY)
    body.append("timestamp", timestamp.toString())
    body.append("signature", signature)

    const destroyUrl = `https://api.cloudinary.com/v1_1/${env.CLOUD_NAME}/image/destroy`
    const res = await fetch(destroyUrl, { method: "POST", body })
    const data = await res.json() as CloudinaryDeleteResponse

    if (!res.ok || data.error) {
      throw new Error(data.error?.message || JSON.stringify(data))
    }

    return { status: "success", result: data.result }
  } catch (err: any) {
    console.error("Delete error:", err)
    return { status: "error", message: err.message || "Failed to delete image" }
  }
}

// ----------------------
// Set (upload/replace) image
// ----------------------
export async function setImage(
  env: Env,
  fileBase64: string,
  oldPublicId?: string
) {
  try {
    const timestamp = Math.floor(Date.now() / 1000)
    const params = { timestamp }
    const signature = await generateSignature(params, env.API_SECRET)

    const body = new FormData()
    body.append("file", fileBase64)
    body.append("api_key", env.API_KEY)
    body.append("timestamp", timestamp.toString())
    body.append("signature", signature)

    const uploadUrl = `https://api.cloudinary.com/v1_1/${env.CLOUD_NAME}/image/upload`
    const res = await fetch(uploadUrl, { method: "POST", body })
    const data = await res.json() as CloudinaryUploadResponse

    if (!res.ok || data.error) {
      throw new Error(data.error?.message || JSON.stringify(data))
    }

    if (oldPublicId) {
      await deleteImage(env, oldPublicId)
    }

    return {
      status: "success",
      public_id: data.public_id,
      url: data.secure_url,
      version: data.version,
    }
  } catch (err: any) {
    console.error("Upload error:", err)
    return { status: "error", message: err.message || "Failed to upload image" }
  }
}

// ----------------------
// Request types
// ----------------------
type SetImageReq = { action: "set"; fileBase64: string; oldPublicId?: string }
type DeleteImageReq = { action: "delete"; publicId: string }

// ----------------------
// Worker fetch handler
// ----------------------
export default {
  async fetch(request: Request, env: Env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders })
    }

    if (request.method !== "POST") {
      return new Response(
        JSON.stringify({ status: "error", message: "Method not allowed" }),
        { headers: corsHeaders, status: 405 }
      )
    }

    try {
      const req = await request.json() as SetImageReq | DeleteImageReq

      if (req.action === "set") {
        const { fileBase64, oldPublicId } = req
        const result = await setImage(env, fileBase64, oldPublicId)
        return new Response(JSON.stringify(result), {
          headers: corsHeaders,
          status: result.status === "success" ? 200 : 400,
        })
      }

      if (req.action === "delete") {
        const { publicId } = req
        const result = await deleteImage(env, publicId)
        return new Response(JSON.stringify(result), {
          headers: corsHeaders,
          status: result.status === "success" ? 200 : 400,
        })
      }

      return new Response(
        JSON.stringify({ status: "error", message: "Invalid action. Use 'set' or 'delete'" }),
        { headers: corsHeaders, status: 400 }
      )
    } catch (err: any) {
      console.error("Worker error:", err)
      return new Response(
        JSON.stringify({ status: "error", message: err.message || "Internal server error" }),
        { headers: corsHeaders, status: 500 }
      )
    }
  },
}