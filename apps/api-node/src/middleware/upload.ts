import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import type { Request, Response, NextFunction } from "express";

const maxSize = 5 * 1024 * 1024;
export const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: maxSize } }).single("file");
const extensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);
export function handleUpload(req: Request, res: Response, next: NextFunction): void {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") { res.status(400).json({ message: "Image must be 5 MB or smaller." }); return; }
    if (err) { res.status(400).json({ message: "Choose an image to upload." }); return; }
    next();
  });
}
export async function saveImage(file: Express.Multer.File | undefined): Promise<string> {
  if (!file || file.size === 0) throw Object.assign(new Error("Choose an image to upload."), { status: 400 });
  const ext = path.extname(file.originalname).toLowerCase();
  if (!extensions.has(ext)) throw Object.assign(new Error("Image must be a .jpg, .jpeg, .png, or .webp file."), { status: 400 });
  const b = file.buffer;
  const valid = ext === ".jpg" || ext === ".jpeg"
    ? b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
    : ext === ".png"
      ? b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP";
  if (!valid) throw Object.assign(new Error("The uploaded file is not a valid image of the selected type."), { status: 400 });
  const filename = `${randomUUID().replaceAll("-", "")}${ext}`;
  const directory = path.resolve(process.cwd(), "public/uploads");
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, filename), b, { flag: "wx" });
  return `/uploads/${filename}`;
}
