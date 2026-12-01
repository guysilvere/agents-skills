#!/usr/bin/env node
/**
 * audit-workflow.mjs — Auditeur déterministe de conformité documentaire & d'ordre du workflow Agence Bulles.
 * Coût : 0 token (~200 ms). Escalade vers ops-quality uniquement en cas d'anomalie.
 *
 * Usage :
 *   node scripts/audit-workflow.mjs [chemin-projet] [--json] [--strict]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function exists(projectDir, relPath) {
  return fs.existsSync(path.join(projectDir, relPath));
}

function isNonEmptyFile(projectDir, relPath) {
  const full = path.join(projectDir, relPath);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return false;
  return fs.readFileSync(full, 'utf8').trim().length > 20;
}

function listFiles(projectDir, relDir, prefix, ext = '.md') {
  const full = path.join(projectDir, relDir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full).filter(f => f.startsWith(prefix) && f.endsWith(ext));
}

function safeGit(projectDir, cmd) {
  try {
    return execSync(`git ${cmd}`, { cwd: projectDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

export function auditProjectWorkflow(projectDir = process.cwd()) {
  const root = path.resolve(projectDir);
  const findings = []; // { level: 'BLOCKER' | 'WARN' | 'OK', area: string, message: string }

  const add = (level, area, message) => findings.push({ level, area, message });

  const hasCadrage = isNonEmptyFile(root, 'docs/CADRAGE.md');
  const hasBlueprint = isNonEmptyFile(root, 'docs/BLUEPRINT.md');
  const hasDesign = isNonEmptyFile(root, 'docs/DESIGN_SYSTEM.md');
  const hasDatabase = isNonEmptyFile(root, 'docs/DATABASE.md');
  const hasRunbook = isNonEmptyFile(root, 'docs/RUNBOOK.md');
  const hasSrc = exists(root, 'src') && fs.readdirSync(path.join(root, 'src')).length > 0;
  const specFiles = listFiles(root, 'docs/specs', 'SPEC-');
  const scenarioFiles = listFiles(root, 'docs/tests', 'SCENARIOS-');

  // Estimation de la phase courante (0 → 10)
  let detectedPhase = 0;
  if (hasCadrage) detectedPhase = 1;
  if (hasBlueprint) detectedPhase = 2;
  if (hasDesign) detectedPhase = 3;
  if (hasDatabase) detectedPhase = 4;
  if (specFiles.length > 0 || scenarioFiles.length > 0) detectedPhase = 5;
  if (hasSrc) detectedPhase = Math.max(detectedPhase, 6);
  if (hasRunbook) detectedPhase = Math.max(detectedPhase, 8);

  // 1. Ordre des phases (ne pas coder sans cadrage/stack/données/spec)
  if (hasSrc) {
    if (!hasCadrage) add('WARN', 'Ordre phases', 'Code présent dans src/ mais docs/CADRAGE.md (Phase 0) absent ou vide.');
    if (!hasBlueprint) add('BLOCKER', 'Ordre phases', 'Code présent dans src/ mais docs/BLUEPRINT.md (Phase 2) absent ou vide.');
    if (!hasDatabase) add('BLOCKER', 'Ordre phases', 'Code présent dans src/ mais docs/DATABASE.md (Phase 4) absent ou vide.');
    if (specFiles.length === 0) add('WARN', 'Ordre phases', 'Code présent dans src/ mais aucune spec docs/specs/SPEC-*.md (Phase 5).');
  }

  // 2. Documents socles attendus dès Phase 4+
  if (detectedPhase >= 4) {
    if (!isNonEmptyFile(root, 'AGENTS.md')) add('WARN', 'Documentation', 'AGENTS.md absent ou vide à la racine.');
    if (!isNonEmptyFile(root, 'README.md')) add('WARN', 'Documentation', 'README.md absent ou vide à la racine.');
    if (!exists(root, '.env.example')) add('WARN', 'Documentation', '.env.example absent.');
  }

  // 3. Cockpit Specs & Tests digitalisés (dès Phase 5)
  if (detectedPhase >= 5) {
    const hasAdminSpecs = exists(root, 'src/routes/admin/specs/+page.svelte');
    const hasAdminTest = exists(root, 'src/routes/admin/test/+page.svelte');
    if (hasSrc && !hasAdminSpecs) {
      add('WARN', 'Cockpit QA', 'Route /admin/specs absente (attendue dès ouverture Phase 5).');
    }
    if (hasSrc && !hasAdminTest) {
      add('WARN', 'Cockpit QA', 'Route /admin/test absente (attendue dès ouverture Phase 5).');
    }
    if (specFiles.length > 0 && scenarioFiles.length === 0) {
      add('BLOCKER', 'Tests QA', `${specFiles.length} spec(s) trouvée(s) mais aucun fichier docs/tests/SCENARIOS-*.md (/test-plan).`);
    }

    // Contrôle du format tabulaire dans chaque SCENARIOS-*.md
    for (const file of scenarioFiles) {
      const content = fs.readFileSync(path.join(root, 'docs/tests', file), 'utf8');
      const hasPurpose = /\*\*Purpose\*\*\s*:/i.test(content);
      const hasTable = /\|\s*#\s*\|\s*Étape/i.test(content);
      if (!hasPurpose || !hasTable) {
        add('WARN', 'Format Tests', `docs/tests/${file} ne respecte pas le format tabulaire (Purpose + tableau # | Étape | Résultat | Statut).`);
      }
    }
  }

  // 4. Sécurité .gitignore & fichiers locaux interdits dans Git
  const gitignorePath = path.join(root, '.gitignore');
  const gitignore = fs.existsSync(gitignorePath) ? fs.readFileSync(gitignorePath, 'utf8') : '';
  if (detectedPhase >= 4) {
    if (!gitignore.includes('credentials.md')) {
      add('BLOCKER', 'Sécurité', 'docs/credentials.md non exclu dans .gitignore.');
    }
    if (!gitignore.includes('*.local.db')) {
      add('BLOCKER', 'Sécurité', '*.local.db non exclu dans .gitignore.');
    }
  }

  const trackedSensitive = safeGit(root, 'ls-files docs/credentials.md "*.local.db" .env');
  if (trackedSensitive) {
    add('BLOCKER', 'Sécurité Git', `Fichier(s) interdit(s) suivi(s) par Git : ${trackedSensitive.replace(/\n/g, ', ')}`);
  }

  // 5. Hygiène Git (branche courante + Conventional Commits)
  const branch = safeGit(root, 'branch --show-current');
  if (branch === 'main' || branch === 'master') {
    const dirty = safeGit(root, 'status --porcelain');
    if (dirty) {
      add('BLOCKER', 'Workflow Git', `Modifications en cours directement sur '${branch}' (basculer sur 'testing').`);
    }
  }

  const recentCommits = safeGit(root, 'log -n 5 --pretty=%s');
  if (recentCommits) {
    const convRe = /^(feat|fix|docs|style|refactor|perf|test|chore|ci|build|revert)(\([a-z0-9._/-]+\))?!?: .+|Merge /;
    const badCommits = recentCommits.split('\n').filter(msg => msg && !convRe.test(msg));
    if (badCommits.length > 0) {
      add('WARN', 'Workflow Git', `${badCommits.length} commit(s) récent(s) hors format Conventional Commits.`);
    }
  }

  const blockers = findings.filter(f => f.level === 'BLOCKER');
  const warnings = findings.filter(f => f.level === 'WARN');
  const verdict = blockers.length > 0 ? 'BLOCKER' : warnings.length > 0 ? 'WARN' : 'OK';

  return {
    project: path.basename(root),
    root,
    detectedPhase,
    verdict,
    counts: { blockers: blockers.length, warnings: warnings.length },
    findings,
  };
}

export function formatMarkdownReport(report) {
  const icon = report.verdict === 'OK' ? '✅' : report.verdict === 'WARN' ? '⚠️' : '⛔';
  const lines = [
    `## Audit Workflow — ${report.project} (Phase estimée : ${report.detectedPhase})`,
    `Verdict : ${icon} **${report.verdict}** (${report.counts.blockers} bloquant(s), ${report.counts.warnings} avertissement(s))`,
  ];

  if (report.findings.length === 0) {
    lines.push('- Documentation et ordre du workflow conformes.');
  } else {
    lines.push('', '| Niveau | Domaine | Constat |', '| :---: | --- | --- |');
    for (const f of report.findings) {
      lines.push(`| ${f.level === 'BLOCKER' ? '⛔' : '⚠️'} ${f.level} | ${f.area} | ${f.message} |`);
    }
  }

  return lines.join('\n');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const strict = args.includes('--strict');
  const targetDir = args.find(a => !a.startsWith('--')) || process.cwd();

  const report = auditProjectWorkflow(targetDir);
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatMarkdownReport(report));
  }

  if (report.counts.blockers > 0) process.exit(2);
  if (strict && report.counts.warnings > 0) process.exit(1);
  process.exit(0);
}
