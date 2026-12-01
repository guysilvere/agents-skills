import { describe, it } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const guardBash = path.join(__dirname, 'guard-bash.mjs');
const guardFiles = path.join(__dirname, 'guard-files.mjs');

function runHook(script, stdinPayload, env = {}) {
  return spawnSync('node', [script], {
    input: JSON.stringify(stdinPayload),
    encoding: 'utf8',
    env: { ...process.env, ...env }
  });
}

describe('SPEC-009 — Garde-fous déterministes (Hooks)', () => {
  it('guard-bash : bloque git push --force', () => {
    const res = runHook(guardBash, { tool_name: 'Bash', tool_input: { command: 'git push origin main --force' } });
    assert.strictEqual(res.status, 2);
    assert.match(res.stderr, /git push --force/);
  });

  it('guard-bash : bloque git add sur .env de production', () => {
    const res = runHook(guardBash, { tool_name: 'Bash', tool_input: { command: 'git add .env.production' } });
    assert.strictEqual(res.status, 2);
    assert.match(res.stderr, /fichier sensible ou secret interdit/);
  });

  it('guard-bash : bloque git add sur credentials.md', () => {
    const res = runHook(guardBash, { tool_name: 'Bash', tool_input: { command: 'git add docs/credentials.md' } });
    assert.strictEqual(res.status, 2);
    assert.match(res.stderr, /fichier sensible ou secret interdit/);
  });

  it('guard-bash : autorise une commande saine sur testing', () => {
    const res = runHook(guardBash, { tool_name: 'Bash', tool_input: { command: 'git status' } });
    assert.strictEqual(res.status, 0);
  });

  it('guard-files : bloque lecture de .env réel', () => {
    const res = runHook(guardFiles, { tool_name: 'Read', tool_input: { file_path: '/app/.env' } });
    assert.strictEqual(res.status, 2);
    assert.match(res.stderr, /fichiers d'environnement réels/);
  });

  it('guard-files : autorise lecture de .env.example et .env.local', () => {
    const r1 = runHook(guardFiles, { tool_name: 'Read', tool_input: { file_path: '/app/.env.example' } });
    assert.strictEqual(r1.status, 0);
    const r2 = runHook(guardFiles, { tool_name: 'Read', tool_input: { file_path: '/app/.env.local' } });
    assert.strictEqual(r2.status, 0);
  });

  it('guard-files : bloque accès direct aux tokens', () => {
    const res = runHook(guardFiles, { tool_name: 'Read', tool_input: { file_path: '/Users/foo/.config/opencode/.tokens/github' } });
    assert.strictEqual(res.status, 2);
    assert.match(res.stderr, /tokens d'agents/);
  });

  it('guard-files : bloque écriture binaire directe sur *.local.db', () => {
    const res = runHook(guardFiles, { tool_name: 'Write', tool_input: { file_path: 'lodgi.local.db' } });
    assert.strictEqual(res.status, 2);
    assert.match(res.stderr, /Écriture binaire directe interdite/);
  });

  it('audit-workflow : détecte une violation d’ordre des phases (src/ sans BLUEPRINT/DATABASE)', async () => {
    const fs = await import('node:fs');
    const os = await import('node:os');
    const { auditProjectWorkflow } = await import('../scripts/audit-workflow.mjs');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ab-audit-bad-'));
    try {
      fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'src', 'app.ts'), 'export const x = 1;\n');
      const report = auditProjectWorkflow(tmp);
      assert.strictEqual(report.verdict, 'BLOCKER');
      assert.ok(report.findings.some(f => f.message.includes('docs/BLUEPRINT.md')));
      assert.ok(report.findings.some(f => f.message.includes('docs/DATABASE.md')));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('audit-workflow : valide un projet conforme (Phase 5 + format tabulaire + gitignore)', async () => {
    const fs = await import('node:fs');
    const os = await import('node:os');
    const { auditProjectWorkflow } = await import('../scripts/audit-workflow.mjs');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ab-audit-ok-'));
    try {
      for (const d of ['docs/specs', 'docs/tests', 'src/routes/admin/specs', 'src/routes/admin/test']) {
        fs.mkdirSync(path.join(tmp, d), { recursive: true });
      }
      const filler = 'Contenu documentaire complet et vérifié pour le projet PWA.\n';
      fs.writeFileSync(path.join(tmp, 'AGENTS.md'), filler);
      fs.writeFileSync(path.join(tmp, 'README.md'), filler);
      fs.writeFileSync(path.join(tmp, '.env.example'), 'DATABASE_URL=file:demo.local.db\n');
      fs.writeFileSync(path.join(tmp, '.gitignore'), 'docs/credentials.md\n*.local.db\n');
      fs.writeFileSync(path.join(tmp, 'docs/CADRAGE.md'), filler);
      fs.writeFileSync(path.join(tmp, 'docs/BLUEPRINT.md'), filler);
      fs.writeFileSync(path.join(tmp, 'docs/DESIGN_SYSTEM.md'), filler);
      fs.writeFileSync(path.join(tmp, 'docs/DATABASE.md'), filler);
      fs.writeFileSync(path.join(tmp, 'docs/specs/SPEC-001-auth.md'), filler);
      fs.writeFileSync(
        path.join(tmp, 'docs/tests/SCENARIOS-001-auth.md'),
        '- **Purpose** : Vérifier le login.\n| # | Étape à suivre | Résultat espéré | Statut |\n| 1 | Login | OK | PASS |\n'
      );
      fs.writeFileSync(path.join(tmp, 'src/routes/admin/specs/+page.svelte'), '<h1>Specs</h1>');
      fs.writeFileSync(path.join(tmp, 'src/routes/admin/test/+page.svelte'), '<h1>Tests</h1>');

      const report = auditProjectWorkflow(tmp);
      assert.strictEqual(report.verdict, 'OK');
      assert.strictEqual(report.findings.length, 0);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('audit-workflow-hook : signale une dérive puis respecte le cooldown', async () => {
    const fs = await import('node:fs');
    const os = await import('node:os');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ab-hook-cool-'));
    const hookScript = path.resolve(import.meta.dirname, 'audit-workflow-hook.mjs');
    try {
      fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'src', 'index.ts'), 'export {};\n');

      const first = spawnSync('node', [hookScript], { cwd: tmp, encoding: 'utf8' });
      assert.strictEqual(first.status, 0);
      assert.match(first.stderr, /\[audit-workflow\]/);

      const second = spawnSync('node', [hookScript], { cwd: tmp, encoding: 'utf8' });
      assert.strictEqual(second.status, 0);
      assert.strictEqual(second.stderr.trim(), '');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
