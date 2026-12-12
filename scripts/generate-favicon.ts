import sharp from "sharp";
import pngToIco from "png-to-ico";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const inputPath = path.join(__dirname, "../public/og-character.png");

  const distDir = path.join(__dirname, "../dist");

  // Standard 32x32 Favicon for browser tabs
  const faviconPath = path.join(__dirname, "../public/favicon.png");
  const faviconDistPath = path.join(distDir, "favicon.png");

  // High-res Apple Touch Icon for iOS/Mac home screens
  const appleTouchIconPath = path.join(
    __dirname,
    "../public/apple-touch-icon.png",
  );
  const appleTouchIconDistPath = path.join(distDir, "apple-touch-icon.png");

  // Legacy .ico format
  const icoPath = path.join(__dirname, "../public/favicon.ico");
  const icoDistPath = path.join(distDir, "favicon.ico");

  if (!fs.existsSync(inputPath)) {
    console.error("❌ og-character.png not Skipping. Skipping Generation.");
    process.exit(0);
  }

  console.log("--- Generating Favicons from Character ---");

  // Icons are tiny, so crop a square around the head instead of shrinking
  // the whole illustration. Fractions are of the source image size.
  const HEAD_CROP = { left: 0.15, top: 0.08, size: 0.7 };
  // Blueprint navy (matches the dark theme / OG image background)
  const ICON_BG = { r: 10, g: 42, b: 79, alpha: 1 };

  const meta = await sharp(inputPath).metadata();
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  const side = Math.round(Math.min(w, h) * HEAD_CROP.size);
  const head = await sharp(inputPath)
    .extract({
      left: Math.min(Math.round(w * HEAD_CROP.left), w - side),
      top: Math.min(Math.round(h * HEAD_CROP.top), h - side),
      width: side,
      height: side,
    })
    .flatten({ background: ICON_BG })
    .png()
    .toBuffer();

  try {
    // Generate standard 32x32 favicon
    await sharp(head).resize(32, 32).toFile(faviconPath);
    if (fs.existsSync(distDir)) {
      fs.copyFileSync(faviconPath, faviconDistPath);
    }
    console.log(`✅ Created favicon.png (32x32) at ${faviconPath}`);

    // Generate legacy .ico from the newly created 32x32 png
    const icoBuffer = await pngToIco(faviconPath);
    fs.writeFileSync(icoPath, icoBuffer);
    if (fs.existsSync(distDir)) {
      fs.writeFileSync(icoDistPath, icoBuffer);
    }
    console.log(`✅ Created favicon.ico (legacy) at ${icoPath}`);

    // Generate Apple Touch Icon 180x180 (solid blueprint-navy background for iOS)
    await sharp(head).resize(180, 180).toFile(appleTouchIconPath);
    if (fs.existsSync(distDir)) {
      fs.copyFileSync(appleTouchIconPath, appleTouchIconDistPath);
    }
    console.log(
      `✅ Created apple-touch-icon.png (180x180) at ${appleTouchIconPath}`,
    );
  } catch (error) {
    console.error("!!! Favicon generation failed:", error);
    process.exit(1);
  }

  console.log("--- Done ---");
}

main();
