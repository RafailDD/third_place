import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const output = path.resolve("public/icons");
const svg = readFileSync(path.resolve("public/favicon.svg"));
mkdirSync(output, { recursive: true });

for (const size of [180, 192, 512]) {
  const name = size === 180 ? "apple-touch-icon.png" : `icon-${size}.png`;
  await sharp(svg).resize(size, size).png().toFile(path.join(output, name));
}

const pin = await sharp(svg).resize(358, 358).png().toBuffer();
await sharp({
  create: {
    width: 512,
    height: 512,
    channels: 4,
    background: "#f6efe3",
  },
})
  .composite([{ input: pin, gravity: "center" }])
  .png()
  .toFile(path.join(output, "icon-maskable-512.png"));
