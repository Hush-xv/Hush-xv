/**
 * 从 wallhaven 榜单随机挑一张宽屏壁纸，裁切并合成嵌入式 HUD 风格主页横幅。
 * 用法：
 *   node scripts/refresh-banner.mjs [本地图片路径]
 * 不带参数时自动请求 wallhaven API 随机挑选（GitHub Actions 里用）。
 */
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const TARGET_W = 1680;
const TARGET_H = 450;
const RADIUS = 24;
const API =
  "https://wallhaven.cc/api/v1/search?categories=110&purity=100&sorting=toplist&order=desc&atleast=1920x1080";

function escapeXml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  }[ch]));
}

async function pickWallpaper() {
  for (let attempt = 0; attempt < 3; attempt++) {
    const page = 1 + Math.floor(Math.random() * 5);
    const res = await fetch(`${API}&page=${page}`);
    if (!res.ok) throw new Error(`wallhaven api ${res.status}`);
    const data = (await res.json()).data ?? [];
    const candidates = data.filter((w) => {
      const [x, y] = [w.dimension_x, w.dimension_y];
      const ratio = x / y;
      return x >= 1920 && ratio >= 1.6 && ratio <= 2.6;
    });
    if (!candidates.length) continue;

    const pick = candidates[Math.floor(Math.random() * Math.min(8, candidates.length))];
    const img = await fetch(pick.path);
    if (!img.ok) throw new Error(`image download ${img.status}`);
    return { buffer: Buffer.from(await img.arrayBuffer()), id: pick.id };
  }
  throw new Error("no suitable wide wallpaper found after 3 attempts");
}

function buildHudSvg(id) {
  const safeId = escapeXml(id);
  const tag = id === "local" ? "LOCAL ASSET · CUSTOM" : `WALLHAVEN #${safeId} · SYNC`;
  return Buffer.from(`
<svg width="${TARGET_W}" height="${TARGET_H}" viewBox="0 0 ${TARGET_W} ${TARGET_H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="topScrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#020617" stop-opacity="0.46"/>
      <stop offset="30%" stop-color="#020617" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="bottomScrim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="42%" stop-color="#020617" stop-opacity="0"/>
      <stop offset="100%" stop-color="#020617" stop-opacity="0.82"/>
    </linearGradient>
  </defs>

  <rect width="${TARGET_W}" height="${TARGET_H}" fill="url(#topScrim)"/>
  <rect width="${TARGET_W}" height="${TARGET_H}" fill="url(#bottomScrim)"/>

  <!-- 顶部左上角状态胶囊 -->
  <rect x="28" y="24" width="292" height="34" rx="17" fill="#020617" fill-opacity="0.62" stroke="#67E8F9" stroke-opacity="0.45" stroke-width="1.2"/>
  <circle cx="48" cy="41" r="4.5" fill="#34D399"/>
  <text x="64" y="46" font-family="DejaVu Sans Mono, Liberation Mono, monospace" font-size="14" font-weight="600" fill="#E2E8F0" letter-spacing="1.2">CH1 · ONLINE // HUSH-XV</text>

  <!-- 右上角示波器角标 -->
  <path d="M1618 26 H1648 V56" fill="none" stroke="#67E8F9" stroke-opacity="0.65" stroke-width="2"/>
  <text x="1604" y="46" text-anchor="end" font-family="DejaVu Sans Mono, Liberation Mono, monospace" font-size="13" fill="#CBD5E1" fill-opacity="0.85" letter-spacing="1">3V3 · SWD · USB-PD</text>

  <!-- 左下角主视觉标题 -->
  <text x="34" y="388" font-family="DejaVu Sans, Liberation Sans, sans-serif" font-size="42" font-weight="700" fill="#F8FAFC" letter-spacing="0.5">Hush-xv</text>
  <text x="36" y="418" font-family="DejaVu Sans Mono, Liberation Mono, monospace" font-size="15" font-weight="600" fill="#67E8F9" letter-spacing="2">EMBEDDED FIRMWARE · HOST TOOLS · TINKERER</text>

  <!-- 右下角壁纸来源水印 -->
  <rect x="1352" y="394" width="298" height="30" rx="15" fill="#020617" fill-opacity="0.62" stroke="#94A3B8" stroke-opacity="0.38" stroke-width="1"/>
  <text x="1501" y="414" text-anchor="middle" font-family="DejaVu Sans Mono, Liberation Mono, monospace" font-size="13" fill="#CBD5E1" letter-spacing="0.8">${tag}</text>

  <!-- 极细内描边 -->
  <rect x="1.5" y="1.5" width="${TARGET_W - 3}" height="${TARGET_H - 3}" rx="${RADIUS - 1}" ry="${RADIUS - 1}" fill="none" stroke="#67E8F9" stroke-opacity="0.34" stroke-width="2"/>
</svg>`);
}

function buildMaskSvg() {
  return Buffer.from(`
<svg width="${TARGET_W}" height="${TARGET_H}" viewBox="0 0 ${TARGET_W} ${TARGET_H}" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="0" width="${TARGET_W}" height="${TARGET_H}" rx="${RADIUS}" ry="${RADIUS}" fill="#ffffff"/>
</svg>`);
}

const localPath = process.argv[2];
let source;
let id = "local";

if (localPath) {
  console.log(`using local file: ${localPath}`);
  source = localPath;
} else {
  console.log("picking wide wallpaper from wallhaven toplist...");
  const picked = await pickWallpaper();
  source = picked.buffer;
  id = picked.id;
  console.log(`picked wallhaven ${id}`);
}

mkdirSync("assets", { recursive: true });

await sharp(source)
  .resize(TARGET_W, TARGET_H, { fit: "cover", position: "attention" })
  .ensureAlpha()
  .composite([
    { input: buildHudSvg(id), blend: "over" },
    { input: buildMaskSvg(), blend: "dest-in" },
  ])
  .png({ compressionLevel: 9 })
  .toFile("assets/banner.png");

console.log(`assets/banner.png generated from ${id}`);
