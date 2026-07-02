const endpoint = process.env.S3_ENDPOINT || undefined
const forcePathStyle = process.env.S3_FORCE_PATH_STYLE === 'true'
const bucket = process.env.S3_BUCKET_NAME!
const publicUrlBase = (process.env.S3_PUBLIC_URL_BASE ?? '').replace(/\/$/, '')

async function getClient() {
  const { S3Client } = await import('@aws-sdk/client-s3')
  return new S3Client({
    region: process.env.AWS_REGION ?? 'us-east-1',
    endpoint,
    forcePathStyle,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  })
}

export async function uploadFile(key: string, body: Buffer, contentType: string): Promise<string> {
  const { PutObjectCommand } = await import('@aws-sdk/client-s3')
  const s3 = await getClient()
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

export async function getFileBuffer(key: string): Promise<Buffer> {
  const { GetObjectCommand } = await import('@aws-sdk/client-s3')
  const s3 = await getClient()
  const resp = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }))
  const chunks: Uint8Array[] = []
  for await (const chunk of resp.Body as AsyncIterable<Uint8Array>) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
