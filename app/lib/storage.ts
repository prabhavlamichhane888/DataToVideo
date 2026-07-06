import type { Client as MinioClient } from 'minio'

// Mirrors render.ts's LOCAL_RENDER split: dev talks to the local MinIO container
// directly via the minio SDK, prod talks to real S3 via aws-sdk. Same env vars
// (S3_ENDPOINT/S3_BUCKET_NAME/AWS_*) back both — only the client differs.
const LOCAL_STORAGE = process.env.LOCAL_RENDER === 'true'

const bucket = process.env.S3_BUCKET_NAME!
const publicUrlBase = (process.env.S3_PUBLIC_URL_BASE ?? '').replace(/\/$/, '')

async function getS3Client() {
  const { S3Client } = await import('@aws-sdk/client-s3')
  return new S3Client({
    region: process.env.AWS_REGION ?? 'us-east-1',
    // S3_ENDPOINT/S3_FORCE_PATH_STYLE let prod point at any S3-compatible provider
    // (Cloudflare R2, Backblaze B2, Sevalla Object Storage) instead of real AWS —
    // documented in .env.example but previously never read here.
    ...(process.env.S3_ENDPOINT ? { endpoint: process.env.S3_ENDPOINT, forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true' } : {}),
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  })
}

let minioClient: MinioClient | null = null

async function getMinioClient() {
  if (minioClient) return minioClient
  const { Client } = await import('minio')
  const url = new URL(process.env.S3_ENDPOINT!)
  minioClient = new Client({
    endPoint: url.hostname,
    port: Number(url.port) || (url.protocol === 'https:' ? 443 : 80),
    useSSL: url.protocol === 'https:',
    accessKey: process.env.AWS_ACCESS_KEY_ID!,
    secretKey: process.env.AWS_SECRET_ACCESS_KEY!,
  })
  return minioClient
}

export async function uploadLocalFile(key: string, body: Buffer, contentType: string): Promise<string> {
  const client = await getMinioClient()
  await client.putObject(bucket, key, body, body.length, { 'Content-Type': contentType })
  return `${publicUrlBase}/${key}`
}

export async function uploadFile(key: string, body: Buffer, contentType: string): Promise<string> {
  if (LOCAL_STORAGE) return uploadLocalFile(key, body, contentType)

  const { PutObjectCommand } = await import('@aws-sdk/client-s3')
  const s3 = await getS3Client()
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  )
  return `${publicUrlBase}/${key}`
}

export async function getLocalFileBuffer(key: string): Promise<Buffer> {
  const client = await getMinioClient()
  const stream = await client.getObject(bucket, key)
  const chunks: Buffer[] = []
  for await (const chunk of stream as AsyncIterable<Buffer>) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export async function getFileBuffer(key: string): Promise<Buffer> {
  if (LOCAL_STORAGE) return getLocalFileBuffer(key)

  const { GetObjectCommand } = await import('@aws-sdk/client-s3')
  const s3 = await getS3Client()
  const resp = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }))
  const chunks: Uint8Array[] = []
  for await (const chunk of resp.Body as AsyncIterable<Uint8Array>) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
