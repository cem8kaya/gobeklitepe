// At most two browser runs at a time: software rendering eats whole CPU cores.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const DIR = path.join(os.tmpdir(), 'gt-locks');
export async function lock() { fs.mkdirSync(DIR, { recursive: true });
  for (;;) { for (const s of [0, 1]) { const f = path.join(DIR, String(s)); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); const rel = () => { try { fs.unlinkSync(f); } catch {} }; process.on('exit', rel); for (const g of ['SIGINT', 'SIGTERM']) process.on(g, () => { rel(); process.exit(1); }); return rel; }
      catch { try { const pid = +fs.readFileSync(f, 'utf8'); if (pid) try { process.kill(pid, 0); if (Date.now() - fs.statSync(f).mtimeMs > 300000) fs.unlinkSync(f); } catch { fs.unlinkSync(f); } } catch {} } } await new Promise((r) => setTimeout(r, 400 + Math.random() * 400)); } }
