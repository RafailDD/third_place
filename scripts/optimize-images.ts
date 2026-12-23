import { readdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const directory = path.resolve("public/screenshots");
const sources = readdirSync(directory).filter(
  (file) => file.endsWith(".jpg") && !file.includes("-720"),
);

for (const file of sources) {
  const source = path.join(directory, file);
  const metadata = await sharp(source).metadata();
  if (!metadata.width || metadata.width <= 720) continue;
  const stem = file.slice(0, -4);
  const resized = sharp(source).resize({ width: 720 });
  await resized.clone().avif({ quality: 55 }).toFile(path.join(directory, `${stem}-720.avif`));
  await resized.clone().webp({ quality: 82 }).toFile(path.join(directory, `${stem}-720.webp`));
  await resized.jpeg({ quality: 82, mozjpeg: true }).toFile(path.join(directory, `${stem}-720.jpg`));
}
