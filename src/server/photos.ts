/// <reference types="node" />
// Server only. ponytail: local disk, dev machine only; move to object storage for production.
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** The bytes of a base64 JPEG, or null for anything else. */
export function decodeJpeg(base64: unknown): Buffer | null {
  if (typeof base64 !== 'string') return null;
  const bytes = Buffer.from(base64, 'base64');
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return isJpeg ? bytes : null;
}

export async function savePhoto(jpeg: Buffer) {
  const folder = path.join(process.cwd(), 'uploads');
  await mkdir(folder, { recursive: true });
  // The name is generated here; nothing from the client reaches the file system.
  await writeFile(path.join(folder, `${Date.now()}-${randomUUID()}.jpg`), jpeg);
}
