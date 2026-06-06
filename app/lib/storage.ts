import fs from 'fs/promises'
import path from 'path'

const LOCAL_STORAGE = path.join(process.cwd(), 'local-storage')
const isLocal = process.env.LOCAL_S3 === 'true'
const appUrl = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000'

export async function uploadFile(key: string, body: Buffer, contentType: string): Promise<string> {
  if (isLocal) {
    const filePath = path.join(LOCAL_STORAGE, key)
    await fs.mkdir(path.dirname(filePath), { recursive: true })
    await fs.writeFile(filePath, body)
    return `${appUrl}/api/local-file/${key}`
  }

  const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3')
  const s3 = new S3Client({
    region: process.env.AWS_REGION ?? 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  })
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  )
  return `https://${process.env.S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`
}

export async function getFileBuffer(key: string): Promise<Buffer> {
  if (isLocal) {
    return fs.readFile(path.join(LOCAL_STORAGE, key))
  }

  const { S3Client, GetObjectCommand } = await import('@aws-sdk/client-s3')
  const s3 = new S3Client({
    region: process.env.AWS_REGION ?? 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  })
  const resp = await s3.send(
    new GetObjectCommand({ Bucket: process.env.S3_BUCKET_NAME, Key: key })
  )
  const chunks: Uint8Array[] = []
  for await (const chunk of resp.Body as AsyncIterable<Uint8Array>) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
