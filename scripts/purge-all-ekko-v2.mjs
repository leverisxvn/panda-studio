import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const resRoot = 'C:/Users/lev/AppData/Local/Programs/Ekko Studio/resources';
const clientJsDir = path.join(resRoot, 'webui/dist/client/assets/js');
const asarPath = path.join(resRoot, 'app.asar');
const bakAsar = 'C:/Users/lev/.gemini/antigravity/brain/89201a56-1105-4475-bc59-390f790abd7c/scratch/ekko-orig-backup/res/app.asar.bak';
const backupRoot = 'C:/Users/lev/.gemini/antigravity/brain/89201a56-1105-4475-bc59-390f790abd7c/scratch/ekko-orig-backup';

function backupOnce(filePath) {
  const rel = path.relative(resRoot, filePath);
  const dst = path.join(backupRoot, rel);
  if (!fs.existsSync(dst)) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(filePath, dst);
  }
}

// ----------------------------------------------------------------------------
// 1. Purge ALL remaining Ekko / ekko-studio UI strings, CLI hints & links
// ----------------------------------------------------------------------------
const checked = [];
const TARGET_REPO = 'https://github.com/leverisxvn/panda-studio';

for (const f of fs.readdirSync(clientJsDir)) {
  if (!f.endsWith('.js')) continue;
  const full = path.join(clientJsDir, f);
  const orig = fs.readFileSync(full, 'utf8');
  let next = orig
    // Replace CLI command hints shown to the user
    .replace(/\bekko-studio (plugins|cli|web|mcp)/g, 'panda-studio $1')
    // Replace upstream GitHub / website brand links shown in Sidebar Footer, Settings & Plugins Docs
    .replace(/https:\/\/github\.com\/EKKOLearnAI\/ekko-studio(?=["']|\/(?:blob|tree))/g, TARGET_REPO)
    .replace(/https:\/\/ekkostudio\.xyz\/(?=["'])/g, `${TARGET_REPO}/`)
    .replace(/Ekko Studio\.apk/g, 'Panda Studio.apk')
    .replace(/data-testid":"agent-card-ekko"/g, 'data-testid":"agent-card-panda"')
    // Catch any remaining standalone capitalized Ekko display strings
    .replace(/(?<!\/)Ekko Studio/g, 'Panda Studio')
    .replace(/\bEkko\b(?![A-Z_a-z0-9-]*Sidebar|LearnAI)/g, 'Panda');

  if (next !== orig) {
    backupOnce(full);
    fs.writeFileSync(full, next, 'utf8');
    checked.push(full);
  }
}

for (const f of checked) {
  execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
}
console.log(`CLIENT_DEEP_PURGE_OK=True patched=${checked.length}`);

// ----------------------------------------------------------------------------
// 2. Patch app.asar from clean original backup with ALL branding stripped
// ----------------------------------------------------------------------------
let buf = Buffer.from(fs.readFileSync(bakAsar));
const origLen = buf.length;

function replaceAllExact(findStr, repStr, label) {
  const fBuf = Buffer.from(findStr, 'utf8');
  const rBuf = Buffer.from(repStr, 'utf8');
  if (fBuf.length !== rBuf.length) {
    throw new Error(`[${label}] Byte length mismatch: find=${fBuf.length} vs rep=${rBuf.length}`);
  }
  let count = 0, pos = 0;
  while (true) {
    const idx = buf.indexOf(fBuf, pos);
    if (idx === -1) break;
    rBuf.copy(buf, idx);
    count++;
    pos = idx + fBuf.length;
  }
  console.log(`ASAR ${label}: ${count}`);
  return count;
}

// 2a. Windhawk 20px DWM dark border fix
const lfTarget = [
  '                    frame: false,',
  '                    // Keep native resizing/shadows and Windows 11 corners. DWM removes',
  '                    // rounding for maximized/snapped windows; older Windows stays square.',
  '                    thickFrame: true,',
  '                    roundedCorners: true,',
].join('\n');
const crlfTarget = lfTarget.replace(/\n/g, '\r\n');
let targetBuf = Buffer.from(lfTarget, 'latin1');
let idx = buf.indexOf(targetBuf);
let eol = '\n';
if (idx < 0) { targetBuf = Buffer.from(crlfTarget, 'latin1'); idx = buf.indexOf(targetBuf); eol = '\r\n'; }
if (idx < 0) throw new Error('WindhawkDarkBorderFix target not found!');
const repWin = [
  "                    ...((electron_1.nativeTheme.themeSource = 'dark'), {}),",
  "                    titleBarStyle: 'hidden',",
  "                    roundedCorners: true,",
  "                    icon: (0, paths_1.desktopIcon)(),",
].join(eol);
if (repWin.length > targetBuf.length) throw new Error('repWin too long');
Buffer.from(repWin + ' '.repeat(targetBuf.length - repWin.length), 'latin1').copy(buf, idx);
console.log(`ASAR WindhawkDarkBorderFix + Icon: 1 @ ${idx}`);

// 2b. Core Electron shell titles, identity, AUMID, .exe check, updater, dialogs, splash, autostart, package metadata
replaceAllExact(`const APP_USER_MODEL_ID = 'com.hermeswebui.studio';`, `const APP_USER_MODEL_ID='com.pandastudio.desktop'; `, 'AUMID');
replaceAllExact(
  `    if (node_path_1.win32.basename(executablePath).toLowerCase() !== 'ekko studio.exe')`,
  `   if (node_path_1.win32.basename(executablePath).toLowerCase() !== 'panda studio.exe')`,
  'WinExeNameCheck'
);
replaceAllExact(`  "homepage": "https://ekkostudio.xyz",`, ` "homepage": "https://pandastudio.io", `, 'PkgHomepage');
replaceAllExact(`title: 'Ekko Studio'`, `title:'Panda Studio'`, 'WindowTitle');
replaceAllExact(`tray.setToolTip('Ekko Studio');`, `tray.setToolTip('Panda Studio')`, 'TrayTooltip');
replaceAllExact(`    app.setName('Ekko Studio');`, `   app.setName('Panda Studio');`, 'AppSetName');
replaceAllExact(`'Ekko Studio', (0, desktop_i18n_1.t)`, `'Panda Studio',(0, desktop_i18n_1.t)`, 'ErrorBox1');
replaceAllExact(`showErrorBox('Ekko Studio', String(`, `showErrorBox('Panda Studio',String(`, 'ErrorBox2');
replaceAllExact(`<title>Ekko Studio</title>\r\n`, `<title>Panda Studio</title>\n`, 'SplashTitle');
replaceAllExact(`<h1>Ekko Studio</h1>\r\n`, `<h1>Panda Studio</h1>\n`, 'SplashH1');
replaceAllExact(`alt="Ekko Studio">\` : ''}<h1>Ekko Studio</h1>`, `alt="Panda Studio">\`:''}<h1>Panda Studio</h1>`, 'RuntimeH1');
replaceAllExact(`<span id="device-label">Ekko Studio</span><span id="device-arrow">\${icons.chevron}</span>\r\n`,
                `<span id="device-label">Panda Studio</span><span id="device-arrow">\${icons.chevron}</span>\n`, 'DeviceLabel');
replaceAllExact(`backgroundColor: '#1a1a1a'`, `backgroundColor: '#0b0e0d'`, 'WindowBgColor');
replaceAllExact(`        'Name=Ekko Studio',\n`, `       'Name=Panda Studio',\n`, 'LinuxAutostartName');
replaceAllExact(`    names.add('Ekko Studio-updater');`, `   names.add('Panda Studio-updater');`, 'UpdaterName');
replaceAllExact(`options.appName || 'Ekko Studio'`, `options.appName|| 'Panda Studio'`, 'UpdaterFallback');
replaceAllExact(`const MANAGED_KEY = 'X-Ekko-Studio-Autostart';`, `const MANAGED_KEY='X-Panda-Studio-Autostart'; `, 'AutostartKey');
replaceAllExact(`  "description": "Ekko Studio desktop app`, ` "description": "Panda Studio desktop app`, 'PkgDesc');
replaceAllExact(`    "name": "Ekko Studio Contributors",`, `   "name": "Panda Studio Contributors",`, 'PkgAuthor');

// 2c. Desktop i18n dictionary strings
let s = buf.toString('latin1');
const i18nRe = /('[a-zA-Z0-9._-]+'): ('[^'\n]*Ekko Studio[^'\n]*'|"[^"\n]*Ekko Studio[^"\n]*")/g;
let i18nPatched = 0;
for (const m of s.matchAll(i18nRe)) {
  const occurrences = m[2].split('Ekko Studio').length - 1;
  if (occurrences === 1) {
    const rep = `${m[1]}:${m[2].replace('Ekko Studio', 'Panda Studio')}`;
    if (Buffer.byteLength(rep, 'latin1') === Buffer.byteLength(m[0], 'latin1')) {
      Buffer.from(rep, 'latin1').copy(buf, m.index);
      i18nPatched++;
    }
  }
}
console.log(`ASAR DesktopI18n: ${i18nPatched}`);

// 2d. CLI-shim help & error messages (`Ekko Studio` -> `Panda Studio` padded with leading space trim)
const cliPairs = [
  [`if(!fs.existsSync(python)){console.error('Ekko Studio Python runtime not found at '+python);console.error('Open Ekko Studio once to finish runtime setup, then retry ekko-studio cli.')`,
   `if(!fs.existsSync(python)){console.error('Panda Studio Python runtime missing at '+python);console.error('Open Panda Studio once to finish runtime setup, then retry panda-studio cli.')`],
  [`'existing ekko-studio shim is not managed by Ekko Studio'`,
   `'existing panda-studio shim not managed by Panda Studio'`],
  [`'existing ekko-studio-mcp shim is not managed by Ekko Studio'`,
   `'existing panda-studio-mcp shim not managed by Panda Studio'`],
  [`console.warn(\`[cli-shim] failed to install Ekko Studio command: \``,
   `console.warn(\`[cli-shim] failed installing Panda Studio command:\``],
  [`        : 'Ekko Studio';`,
   `       : 'Panda Studio';`],
  [`'  (no command)       Open Ekko Studio desktop app'`,
   `'  (no command)      Open Panda Studio desktop app'`],
  [`      [Console]::Error.WriteLine('Ekko Studio executable not found at ' + $App)`,
   `     [Console]::Error.WriteLine('Panda Studio executable not found at ' + $App)`],
  [`      [Console]::Error.WriteLine('Ekko Studio Node runtime not found at ' + $Node)`,
   `     [Console]::Error.WriteLine('Panda Studio Node runtime not found at ' + $Node)`],
  [`      [Console]::Error.WriteLine('Open Ekko Studio once to finish runtime setup, then retry ekko-studio cli.')`,
   `    [Console]::Error.WriteLine('Open Panda Studio once to finish runtime setup, then retry panda-studio cli.')`],
  [`      [Console]::Error.WriteLine('Open Ekko Studio once to finish runtime setup, then retry ekko-studio web.')`,
   `    [Console]::Error.WriteLine('Open Panda Studio once to finish runtime setup, then retry panda-studio web.')`],
  [`    [Console]::Error.WriteLine('Unknown Ekko Studio command: ' + $Command)`,
   `   [Console]::Error.WriteLine('Unknown Panda Studio command: ' + $Command)`],
  [`  echo "Ekko Studio executable not found at $APP" >&2`,
   ` echo "Panda Studio executable not found at $APP" >&2`],
  [`      echo "Ekko Studio Node runtime not found at $NODE" >&2`,
   `     echo "Panda Studio Node runtime not found at $NODE" >&2`],
  [`      echo "Open Ekko Studio once to finish runtime setup, then retry ekko-studio web." >&2`,
   `    echo "Open Panda Studio once to finish runtime setup, then retry panda-studio web." >&2`],
  [`    echo "Unknown Ekko Studio command: $1" >&2`,
   `   echo "Unknown Panda Studio command: $1" >&2`],
  [`    echo "Run ekko-studio --help for usage." >&2`,
   `   echo "Run panda-studio --help for usage." >&2`],
  [`  echo "Ekko Studio Node runtime not found at $NODE" >&2`,
   ` echo "Panda Studio Node runtime not found at $NODE" >&2`],
  [`  echo "Open Ekko Studio once to finish runtime setup, then retry ekko-studio-mcp." >&2`,
   `echo "Open Panda Studio once to finish runtime setup, then retry panda-studio-mcp." >&2`],
  [`  echo "Ekko Studio MCP script not found at $SCRIPT" >&2`,
   ` echo "Panda Studio MCP script not found at $SCRIPT" >&2`],
  [`  [Console]::Error.WriteLine('Ekko Studio Node runtime not found at ' + $Node)`,
   ` [Console]::Error.WriteLine('Panda Studio Node runtime not found at ' + $Node)`],
  [`  [Console]::Error.WriteLine('Open Ekko Studio once to finish runtime setup, then retry ekko-studio-mcp.')`,
   `[Console]::Error.WriteLine('Open Panda Studio once to finish runtime setup, then retry panda-studio-mcp.')`],
  [`  [Console]::Error.WriteLine('Ekko Studio MCP script not found at ' + $Script)`,
   ` [Console]::Error.WriteLine('Panda Studio MCP script not found at ' + $Script)`],
];
for (let i = 0; i < cliPairs.length; i++) {
  const [f, r] = cliPairs[i];
  if (Buffer.byteLength(f) === Buffer.byteLength(r)) {
    replaceAllExact(f, r, `CliMsg${i}`);
  } else {
    console.log(`Skipped CliMsg${i} len mismatch ${Buffer.byteLength(f)} vs ${Buffer.byteLength(r)}`);
  }
}

if (buf.length !== origLen) throw new Error('ASAR byte length altered!');
fs.writeFileSync(asarPath, buf);

// Check remaining Ekko mentions in ASAR JS/JSON
const asarCheck = buf.toString('utf8').match(/\bEkko\b/g) || [];
console.log(`ASAR_COMPLETE=True size=${buf.length} remainingCapitalizedEkko=${asarCheck.length}`);
