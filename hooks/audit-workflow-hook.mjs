#!/usr/bin/env node
/**
 * audit-workflow-hook.mjs — Hook périodique à cooldown (événement Stop).
 * Ne tourne PAS à chaque prompt : au plus 1 fois toutes les 4h par projet (configurable via WORKFLOW_AUDIT_COOLDOWN_HOURS).
 * Silencieux (0 token) si conforme ; signale les dérives sur stderr (non bloquant, exit 0).
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const cwd = process.cwd();
const force = process.env.WORKFLOW_AUDIT_FORCE === '1';
const cooldownHours = Number.parseFloat(process.env.WORKFLOW_AUDIT_COOLDOWN_HOURS || '4');
const cooldownMs = Math.max(0.01, Number.isFinite(cooldownHours) ? cooldownHours : 4) * 3600 * 1000;

// Ignorer le dépôt agents-skills lui-même (validé par validate-setup.mjs) et les dossiers hors projet PWA
if (
  fs.existsSync(path.join(cwd, 'scripts', 'validate-setup.mjs')) &&
  fs.existsSync(path.join(cwd, 'agents-src'))
) {
  process.exit(0);
}

if (!fs.existsSync(path.join(cwd, 'docs')) && !fs.existsSync(path.join(cwd, 'src'))) {
  process.exit(0);
}

// Vérification du cooldown par projet (stocké dans os.tmpdir(), zéro pollution Git)
const projectHash = crypto.createHash('sha1').update(cwd).digest('hex').slice(0, 12);
const stampPath = path.join(os.tmpdir(), `agence-bulles-workflow-audit-${projectHash}.ts`);

if (!force && fs.existsSync(stampPath)) {
  const lastRun = Number.parseInt(fs.readFileSync(stampPath, 'utf8').trim(), 10);
  if (!Number.isNaN(lastRun) && Date.now() - lastRun < cooldownMs) {
    process.exit(0);
  }
}

// Résolution du moteur déterministe audit-workflow.mjs
const candidates = [
  path.resolve(path.dirname(new URL(import.meta.url).pathname), '../scripts/audit-workflow.mjs'),
  path.join(os.homedir(), 'Projets', 'agents-skills', 'scripts', 'audit-workflow.mjs'),
];
const enginePath = candidates.find(p => fs.existsSync(p));
if (!enginePath) {
  process.exit(0);
}

try {
  fs.writeFileSync(stampPath, String(Date.now()), 'utf8');
  const { auditProjectWorkflow } = await import(pathToFileURL(enginePath).href);
  const report = auditProjectWorkflow(cwd);

  if (report.verdict === 'OK') {
    process.exit(0);
  }

  const icon = report.verdict === 'BLOCKER' ? '⛔' : '⚠️';
  const summary = report.findings
    .slice(0, 4)
    .map(f => `  - [${f.level}] ${f.area} : ${f.message}`)
    .join('\n');

  process.stderr.write(
    `\n${icon} [audit-workflow] ${report.project} (Phase ${report.detectedPhase}) — ${report.counts.blockers} bloquant(s), ${report.counts.warnings} avertissement(s) :\n${summary}\n→ Lance /audit-workflow (ops-quality) pour le diagnostic complet.\n`
  );
} catch {
  // Ne jamais bloquer une session sur une erreur interne du hook d'audit
}

process.exit(0);
