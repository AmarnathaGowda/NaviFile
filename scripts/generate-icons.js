/**
 * Generates all launcher icons from assets/icon/*.svg.
 * Rerun after editing the SVGs:  node scripts/generate-icons.js
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const MASTER = path.join(ROOT, 'assets/icon/icon-master.svg');
const FOREGROUND = path.join(ROOT, 'assets/icon/icon-foreground.svg');

const BACKGROUND_SVG = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="1024" x2="1024" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#083D8C"/>
      <stop offset="0.5" stop-color="#1173D4"/>
      <stop offset="1" stop-color="#38D6F5"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
</svg>`);
const RES = path.join(ROOT, 'android/app/src/main/res');
const APPICONSET = path.join(ROOT, 'ios/NaviFile/Images.xcassets/AppIcon.appiconset');

// Legacy launcher icons get the superellipse corner radius baked in
// (rx 228/1024); adaptive and iOS icons are full-bleed — the OS masks them.
const CORNER_RATIO = 228 / 1024;

const DENSITIES = [
  { dir: 'mipmap-mdpi', launcher: 48, foreground: 108 },
  { dir: 'mipmap-hdpi', launcher: 72, foreground: 162 },
  { dir: 'mipmap-xhdpi', launcher: 96, foreground: 216 },
  { dir: 'mipmap-xxhdpi', launcher: 144, foreground: 324 },
  { dir: 'mipmap-xxxhdpi', launcher: 192, foreground: 432 },
];

function roundedMask(size, radius) {
  return Buffer.from(
    `<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="#fff"/></svg>`,
  );
}

function circleMask(size) {
  const r = size / 2;
  return Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${r}" cy="${r}" r="${r}" fill="#fff"/></svg>`,
  );
}

async function masked(svgPath, size, maskBuffer) {
  const base = await sharp(svgPath).resize(size, size).png().toBuffer();
  return sharp(base)
    .composite([{ input: await sharp(maskBuffer).png().toBuffer(), blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function main() {
  for (const { dir, launcher, foreground } of DENSITIES) {
    const out = path.join(RES, dir);
    fs.mkdirSync(out, { recursive: true });

    const radius = Math.round(launcher * CORNER_RATIO);
    fs.writeFileSync(
      path.join(out, 'ic_launcher.png'),
      await masked(MASTER, launcher, roundedMask(launcher, radius)),
    );
    fs.writeFileSync(
      path.join(out, 'ic_launcher_round.png'),
      await masked(MASTER, launcher, circleMask(launcher)),
    );
    fs.writeFileSync(
      path.join(out, 'ic_launcher_foreground.png'),
      await sharp(FOREGROUND).resize(foreground, foreground).png().toBuffer(),
    );
    fs.writeFileSync(
      path.join(out, 'ic_launcher_bg.png'),
      await sharp(BACKGROUND_SVG).resize(foreground, foreground).removeAlpha().png().toBuffer(),
    );
    console.log(`${dir}: launcher ${launcher}px, foreground+bg ${foreground}px`);
  }

  // iOS: single 1024 universal icon, alpha stripped (App Store requirement).
  fs.mkdirSync(APPICONSET, { recursive: true });
  await sharp(MASTER).resize(1024, 1024).removeAlpha().png().toFile(
    path.join(APPICONSET, 'AppIcon-1024.png'),
  );
  fs.writeFileSync(
    path.join(APPICONSET, 'Contents.json'),
    JSON.stringify(
      {
        images: [
          {
            filename: 'AppIcon-1024.png',
            idiom: 'universal',
            platform: 'ios',
            size: '1024x1024',
          },
        ],
        info: { author: 'xcode', version: 1 },
      },
      null,
      2,
    ) + '\n',
  );
  console.log('ios: AppIcon-1024.png + Contents.json');

  // --- Store listing assets ---
  const STORE = path.join(ROOT, 'store-assets');
  const APPSTORE = path.join(STORE, 'appstore');
  const PLAYSTORE = path.join(STORE, 'playstore');
  fs.mkdirSync(APPSTORE, { recursive: true });
  fs.mkdirSync(PLAYSTORE, { recursive: true });

  // App Store: 1024x1024, opaque (Apple rejects alpha), no baked corners.
  await sharp(MASTER).resize(1024, 1024).removeAlpha().png().toFile(
    path.join(APPSTORE, 'appstore-icon-1024.png'),
  );

  // Play Store: 512x512 full-square; Play applies its own mask.
  await sharp(MASTER).resize(512, 512).png().toFile(
    path.join(PLAYSTORE, 'playstore-icon-512.png'),
  );

  // Play Store feature graphic: 1024x500.
  const FEATURE_SVG = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
  <defs>
    <linearGradient id="fbg" x1="0" y1="500" x2="1024" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#083D8C"/>
      <stop offset="0.5" stop-color="#1173D4"/>
      <stop offset="1" stop-color="#38D6F5"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="500" fill="url(#fbg)"/>
  <g transform="translate(48 -8) scale(0.5)">
    <path d="M 318 434 H 444 L 498 497 H 716 A 30 30 0 0 1 746 527 V 664 A 36 36 0 0 1 710 700 H 328 A 36 36 0 0 1 292 664 V 460 A 26 26 0 0 1 318 434 Z" fill="#FFFFFF"/>
    <g transform="rotate(22 512 470)">
      <polygon points="512,228 458,446 512,584" fill="#FFFFFF"/>
      <polygon points="512,228 566,446 512,584" fill="#9FD9F8"/>
    </g>
    <path d="M 330 700 L 374 556 H 752 L 708 700 Z" fill="#D7F1FF" stroke="#D7F1FF" stroke-width="18" stroke-linejoin="round"/>
    <path d="M 296 806 Q 512 736 728 806" fill="none" stroke="#8FDBFF" stroke-width="26" stroke-linecap="round"/>
  </g>
  <text x="490" y="240" font-family="Helvetica, Arial, sans-serif" font-size="92" font-weight="bold" fill="#FFFFFF">NaviFile</text>
  <text x="492" y="298" font-family="Helvetica, Arial, sans-serif" font-size="26" fill="#D7F1FF">The web and your files, one address bar</text>
</svg>`);
  await sharp(FEATURE_SVG).removeAlpha().png().toFile(
    path.join(PLAYSTORE, 'playstore-feature-graphic-1024x500.png'),
  );

  console.log('store-assets: appstore 1024, playstore 512 + feature graphic');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
