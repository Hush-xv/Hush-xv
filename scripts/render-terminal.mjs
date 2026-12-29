/**
 * 自动拉取近期活跃原创仓库，渲染暗/亮双主题硬件终端 SVG 卡片。
 * 输出：
 *   assets/terminal-dark.svg
 *   assets/terminal-light.svg
 */
import { mkdirSync, writeFileSync } from "node:fs";

const USERNAME = "Hush-xv";
const FALLBACK_REPOS = ["xSerial", "mcu-dev-skill", "QuarkTS-kernel-standalone"];

function escapeXml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  }[ch]));
}

async function fetchRecentRepos() {
  try {
    const headers = {
      Accept: "application/vnd.github+json",
      "User-Agent": "Hush-xv-profile-renderer",
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }
    const res = await fetch(
      `https://api.github.com/users/${USERNAME}/repos?sort=pushed&direction=desc&per_page=15&type=owner`,
      { headers }
    );
    if (!res.ok) throw new Error(`github api ${res.status}`);
    const repos = await res.json();
    const picked = repos
      .filter((r) => !r.fork && !r.archived && r.name !== USERNAME)
      .slice(0, 3)
      .map((r) => r.name);
    return picked.length ? picked : FALLBACK_REPOS;
  } catch (err) {
    console.warn(`fallback to default repos: ${err.message}`);
    return FALLBACK_REPOS;
  }
}

function formatShipping(repos) {
  const joined = repos.map((n) => `"${n}"`).join(", ");
  return joined.length <= 54 ? `[${joined}]` : `[${repos.slice(0, 2).map((n) => `"${n}"`).join(", ")}]`;
}

function renderTerminalSvg(mode, shippingText) {
  const isDark = mode === "dark";
  const c = isDark
    ? {
        bg: "#0D1117",
        headerBg: "#161B22",
        border: "#1F2937",
        title: "#8B949E",
        prompt: "#34D399",
        cmd: "#67E8F9",
        key: "#F0ABFC",
        text: "#E6EDF3",
        muted: "#8B949E",
        wave: "#22D3EE",
        waveOpacity: "0.14",
        barStart: "#0891B2",
        barMid: "#22D3EE",
        barEnd: "#F0ABFC",
      }
    : {
        bg: "#F8FAFC",
        headerBg: "#F1F5F9",
        border: "#CBD5E1",
        title: "#64748B",
        prompt: "#059669",
        cmd: "#0E7490",
        key: "#9333EA",
        text: "#1E293B",
        muted: "#64748B",
        wave: "#0891B2",
        waveOpacity: "0.12",
        barStart: "#0E7490",
        barMid: "#0891B2",
        barEnd: "#A855F7",
      };

  const segments = Array.from({ length: 24 }, (_, i) => {
    const x = 136 + i * 11;
    return `<rect x="${x}" y="216" width="7" height="12" rx="2" fill="url(#barGrad-${mode})"/>`;
  }).join("");

  const safeShipping = escapeXml(shippingText);

  return `<svg width="840" height="258" viewBox="0 0 840 258" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Hush-xv terminal">
  <defs>
    <clipPath id="termClip-${mode}">
      <rect x="1" y="1" width="838" height="256" rx="14"/>
    </clipPath>
    <linearGradient id="barGrad-${mode}" x1="136" y1="0" x2="400" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="${c.barStart}"/>
      <stop offset="60%" stop-color="${c.barMid}"/>
      <stop offset="100%" stop-color="${c.barEnd}"/>
    </linearGradient>
  </defs>

  <g clip-path="url(#termClip-${mode})">
    <rect width="840" height="258" fill="${c.bg}"/>
    <rect width="840" height="36" fill="${c.headerBg}"/>
    <line x1="0" y1="36" x2="840" y2="36" stroke="${c.border}" stroke-width="1"/>

    <!-- 右下角示波器装饰波形 -->
    <path d="M510 222 L545 222 L556 196 L568 238 L582 178 L596 242 L610 202 L622 222 L668 222 L680 204 L692 232 L704 190 L718 236 L730 222 L820 222"
          fill="none" stroke="${c.wave}" stroke-opacity="${c.waveOpacity}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- 窗口按钮 -->
    <circle cx="22" cy="18" r="5.5" fill="#FF5F56"/>
    <circle cx="40" cy="18" r="5.5" fill="#FFBD2E"/>
    <circle cx="58" cy="18" r="5.5" fill="#27C93F"/>

    <!-- 标题与串口状态 -->
    <text x="420" y="22" text-anchor="middle" font-family="'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="12" fill="${c.title}">hush-xv@bench — zsh — RTT / USB-PD / Tools</text>
    <circle cx="718" cy="18" r="3.5" fill="${c.prompt}">
      <animate attributeName="opacity" values="1;0.3;1" dur="2.2s" repeatCount="indefinite"/>
    </circle>
    <text x="728" y="22" font-family="'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" fill="${c.muted}">115200 8N1</text>

    <!-- 终端正文 -->
    <g font-family="'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="13.5">
      <text x="26" y="66"><tspan fill="${c.prompt}">$</tspan> <tspan fill="${c.cmd}">whoami</tspan></text>
      <text x="26" y="88" fill="${c.text}">Hush-xv  <tspan fill="${c.muted}">//</tspan>  Embedded Firmware · Host Tools · Tinkerer  <tspan fill="${c.muted}">@ Nanjing</tspan></text>

      <text x="26" y="118"><tspan fill="${c.prompt}">$</tspan> <tspan fill="${c.cmd}">cat bench.toml</tspan></text>
      <text x="26" y="140"><tspan fill="${c.key}">focus</tspan><tspan x="102" fill="${c.muted}">=</tspan><tspan x="118" fill="${c.text}">["MCU / RTOS", "USB-PD &amp; WebUSB", "Desktop Host Tools"]</tspan></text>
      <text x="26" y="162"><tspan fill="${c.key}">shipping</tspan><tspan x="102" fill="${c.muted}">=</tspan><tspan x="118" fill="${c.text}">${safeShipping}</tspan></text>
      <text x="26" y="184"><tspan fill="${c.key}">motto</tspan><tspan x="102" fill="${c.muted}">=</tspan><tspan x="118" fill="${c.text}">"顺手把一切工具化，记录技术与生活"</tspan></text>

      <text x="26" y="210"><tspan fill="${c.prompt}">$</tspan> <tspan fill="${c.cmd}">probe --signal curiosity</tspan></text>
      <text x="26" y="227" fill="${c.muted}">curiosity</text>
      ${segments}
      <text x="412" y="227" fill="${c.cmd}" font-weight="600">100%</text>
      <text x="456" y="227" fill="${c.prompt}">[LOCKED]</text>
      <rect x="530" y="215" width="8" height="14" rx="1.5" fill="${c.cmd}">
        <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" dur="1.1s" repeatCount="indefinite"/>
      </rect>
    </g>
  </g>

  <rect x="1" y="1" width="838" height="256" rx="14" fill="none" stroke="${c.border}" stroke-width="1"/>
</svg>
`;
}

const repos = await fetchRecentRepos();
const shippingText = formatShipping(repos);

mkdirSync("assets", { recursive: true });
writeFileSync("assets/terminal-dark.svg", renderTerminalSvg("dark", shippingText), "utf8");
writeFileSync("assets/terminal-light.svg", renderTerminalSvg("light", shippingText), "utf8");
console.log(`terminal SVGs generated with shipping=${shippingText}`);
