export interface Env {
  API_KEY: string
  API_SECRET: string
  API_ENV: string
  CLOUD_NAME: string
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
async function generateSignature(params: Record<string, any>, apiSecret: string) {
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
    const data = (await res.json()) as Record<string, any>

    if (!res.ok) throw new Error(JSON.stringify(data))

    return { status: "success", result: data.result }
  } catch (err: any) {
    return { status: "error", message: err.message }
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
    // Delete old image if exists
    if (oldPublicId) {
      await deleteImage(env, oldPublicId)
    }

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
    const data = (await res.json()) as Record<string, any>

    if (!res.ok) throw new Error(JSON.stringify(data))

    return {
      status: "success",
      public_id: data.public_id,
      url: data.secure_url,
      version: data.version,
    }
  } catch (err: any) {
    return { status: "error", message: err.message }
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
    try {
      const req = (await request.json()) as SetImageReq | DeleteImageReq

      if (req.action === "set") {
        const { fileBase64, oldPublicId } = req
        const result = await setImage(env, fileBase64, oldPublicId)
        return new Response(JSON.stringify(result), {
          headers: { "Content-Type": "application/json" },
        })
      }

      if (req.action === "delete") {
        const { publicId } = req
        const result = await deleteImage(env, publicId)
        return new Response(JSON.stringify(result), {
          headers: { "Content-Type": "application/json" },
        })
      }

      return new Response(
        JSON.stringify({ status: "error", message: "Invalid action" }),
        { headers: { "Content-Type": "application/json" }, status: 400 }
      )
    } catch (err: any) {
      return new Response(JSON.stringify({ status: "error", message: err.message }), {
        headers: { "Content-Type": "application/json" },
        status: 500,
      })
    }
  },
}
