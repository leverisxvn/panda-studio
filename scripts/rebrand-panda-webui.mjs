import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const resRoot = 'C:/Users/lev/AppData/Local/Programs/Ekko Studio/resources';
const clientJsDir = path.join(resRoot, 'webui/dist/client/assets/js');
const serverDir = path.join(resRoot, 'webui/dist/server');
const skillsDir = path.join(resRoot, 'webui/dist/ekko-skills');
const backupRoot = 'C:/Users/lev/.gemini/antigravity/brain/89201a56-1105-4475-bc59-390f790abd7c/scratch/ekko-orig-backup';

function backupToScratch(filePath) {
  const rel = path.relative(resRoot, filePath);
  const dst = path.join(backupRoot, rel);
  if (!fs.existsSync(dst)) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(filePath, dst);
  }
}

// Safely replace display text inside JS files without touching URLs, imports, or Component names
function rebrandDisplayJs(src, isLocaleFile) {
  let out = src;
  // 1. Replace "Ekko Studio" (skip URLs like /Ekko Studio.apk)
  out = out.replace(/(?<!\/)Ekko Studio(?!\.apk)/g, 'Panda Studio');
  if (isLocaleFile) {
    // Replace capitalized standalone "Ekko" in locale display strings (never EkkoConfigSidebar / EKKO / lowercase ekko)
    out = out.replace(/\bEkko\b(?![A-Z_a-z0-9-]*Sidebar|LearnAI)/g, 'Panda');
  } else {
    // In view/server JS: only replace explicit safe display phrases
    out = out
      .replace(/name:"Ekko",provider:"Panda Studio"/g, 'name:"Panda",provider:"Panda Studio"')
      .replace(/\bEkko (Agent|Skills|Memory|AI|Computer Use|database|session|profile|summarization|summarizer|Skill)/g, 'Panda $1')
      .replace(/Ekko ·/g, 'Panda ·');
  }
  return out;
}

const localeRe = /^(en|zh|zh-TW|ja|ko|de|es|fr|pt|ru|ar|tr|theme-appearance-locales)-.*\.js$/i;
const extraClientViews = /^(ChatView|LoginView|ConnectionsPanel|app|AgentManagerView|SettingsView|ModelsView|McpView|MemoryView|SkillsView|StudioPluginsView)-.*\.js$/i;

let patchedCount = 0;
const checkedFiles = [];

// 1. Frontend JS bundles
for (const fname of fs.readdirSync(clientJsDir)) {
  if (!fname.endsWith('.js')) continue;
  const isLocale = localeRe.test(fname);
  const isView = extraClientViews.test(fname);
  if (!isLocale && !isView) continue;

  const full = path.join(clientJsDir, fname);
  const orig = fs.readFileSync(full, 'utf8');
  if (!orig.includes('Ekko')) continue;

  const next = rebrandDisplayJs(orig, isLocale);
  if (next !== orig) {
    backupToScratch(full);
    fs.writeFileSync(full, next, 'utf8');
    patchedCount++;
    checkedFiles.push(full);
  }
}

// 2. Backend server/index.js
const serverJs = path.join(serverDir, 'index.js');
if (fs.existsSync(serverJs)) {
  const orig = fs.readFileSync(serverJs, 'utf8');
  const next = rebrandDisplayJs(orig, false);
  if (next !== orig) {
    backupToScratch(serverJs);
    fs.writeFileSync(serverJs, next, 'utf8');
    patchedCount++;
    checkedFiles.push(serverJs);
  }
}

// 3. Backend server/openapi.json (titles, descriptions, tags only — keep API paths intact!)
const openapiPath = path.join(serverDir, 'openapi.json');
if (fs.existsSync(openapiPath)) {
  const orig = fs.readFileSync(openapiPath, 'utf8');
  const obj = JSON.parse(orig);
  const rebrandVal = (v) =>
    typeof v === 'string'
      ? v.replace(/Ekko Studio/g, 'Panda Studio').replace(/\bEkko\b/g, 'Panda')
      : v;

  if (obj.info) {
    obj.info.title = rebrandVal(obj.info.title);
    obj.info.description = rebrandVal(obj.info.description);
  }
  if (Array.isArray(obj.tags)) {
    for (const t of obj.tags) {
      t.name = rebrandVal(t.name);
      t.description = rebrandVal(t.description);
    }
  }
  if (obj.paths) {
    for (const pObj of Object.values(obj.paths)) {
      for (const op of Object.values(pObj)) {
        if (op && typeof op === 'object') {
          if (op.summary) op.summary = rebrandVal(op.summary);
          if (op.description) op.description = rebrandVal(op.description);
          if (Array.isArray(op.tags)) op.tags = op.tags.map(rebrandVal);
        }
      }
    }
  }
  backupToScratch(openapiPath);
  fs.writeFileSync(openapiPath, JSON.stringify(obj, null, 2), 'utf8');
  patchedCount++;
}

// 4. Skill helper scripts error strings
for (const rel of [
  'grok-image-to-video/scripts/grok-image-to-video.mjs',
  'image-gen/scripts/studio-image-gen.mjs',
]) {
  const full = path.join(skillsDir, rel);
  if (fs.existsSync(full)) {
    const orig = fs.readFileSync(full, 'utf8');
    const next = orig.replace(/Ekko Studio/g, 'Panda Studio');
    if (next !== orig) {
      backupToScratch(full);
      fs.writeFileSync(full, next, 'utf8');
      patchedCount++;
      checkedFiles.push(full);
    }
  }
}

// Syntax verify every modified JS/MJS file!
for (const f of checkedFiles) {
  execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
}

console.log(`REBRAND_WEBUI_BACKEND_OK=True patchedFiles=${patchedCount} syntaxChecked=${checkedFiles.length}`);
