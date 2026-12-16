import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const tmpDir = path.join(root, "dist-offline-tmp");
const outDir = path.join(root, "offline");
const outFile = path.join(outDir, "Diagnosis-with-AI-Offline.html");

function toDataUri(relPublicPath, mimeType) {
  const fullPath = path.join(root, "public", relPublicPath);
  const buf = fs.readFileSync(fullPath);
  return `data:${mimeType};base64,${buf.toString("base64")}`;
}

try {
  execSync("npx vite build --config vite.offline.config.ts", {
    cwd: root,
    stdio: "inherit",
  });

  const assetsDir = path.join(tmpDir, "assets");
  const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
  const jsFiles = assetFiles.filter((f) => f.endsWith(".js"));
  const cssFiles = assetFiles.filter((f) => f.endsWith(".css"));

  if (jsFiles.length !== 1) {
    throw new Error(`Expected 1 JS bundle, found ${jsFiles.length}: ${jsFiles.join(", ")}`);
  }

  let html = fs.readFileSync(path.join(tmpDir, "index.html"), "utf8");
  let jsCode = fs.readFileSync(path.join(assetsDir, jsFiles[0]), "utf8");
  let cssCode = cssFiles.map((f) => fs.readFileSync(path.join(assetsDir, f), "utf8")).join("\n");

  const faviconData = toDataUri("favicon.ico", "image/x-icon");
  const caseLegData = toDataUri("assets/case_leg.jpg", "image/jpeg");
  const claudeMascotData = toDataUri("assets/claude_mascot.png", "image/png");
  const bgVideoData = toDataUri(
    "assets/aistudio/motionsites-background-98f359af__1__4ca03b98.mp4",
    "video/mp4",
  );

  // Inline binary media URLs directly into the compiled JS bundle
  jsCode = jsCode
    .split("/assets/case_leg.jpg")
    .join(caseLegData)
    .split("/assets/claude_mascot.png")
    .join(claudeMascotData)
    .split("/assets/aistudio/motionsites-background-98f359af__1__4ca03b98.mp4")
    .join(bgVideoData);

  // Escape closing script/style tags inside inlined payloads
  const safeJs = jsCode.replace(/<\/script/gi, () => "<\\/script");
  const safeCss = cssCode.replace(/<\/style/gi, () => "<\\/style");

  // Clean external/root links for instant 100% offline execution
  html = html
    .replace(
      /<link[^>]*href="[^"]*favicon\.ico"[^>]*>/i,
      () => `<link rel="icon" href="${faviconData}" type="image/x-icon" />`,
    )
    .replace(/<link[^>]*rel="preload"[^>]*case_leg\.jpg[^>]*>\s*/i, "")
    .replace(/<link[^>]*fonts\.googleapis\.com[^>]*>\s*/gi, "")
    .replace(/<link[^>]*fonts\.gstatic\.com[^>]*>\s*/gi, "")
    .replace(/<link[^>]*rel="stylesheet"[^>]*assets\/[^>]*>\s*/gi, "")
    .replace(/<script[^>]*src="[^"]*assets\/[^"]*"[^>]*><\/script>\s*/gi, "");

  if (safeCss) {
    html = html.replace("</head>", () => `  <style>${safeCss}</style>\n  </head>`);
  }

  html = html.replace("</body>", () => `  <script>${safeJs}</script>\n  </body>`);

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outFile, html, "utf8");

  const sizeMb = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
  console.log(`\nStandalone offline HTML created: ${outFile} (${sizeMb} MB)`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
