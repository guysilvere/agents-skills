/**
 * sync-specs.ts — Synchronisation bidirectionnelle Markdown ↔ SQLite/Turso (<projet>.local.db)
 * et lecture directe par l'IA des specs (/admin/specs), tests (/admin/test), résultats & commentaires.
 *
 * Usage:
 *   npx tsx sync-specs.ts [--dry-run] [--export-md]
 */

import fs from 'node:fs';
import path from 'node:path';

export interface ParsedSpec {
  id: string;
  theme: string;
  title: string;
  summary: string;
  acceptanceCriteria: string[];
  status: 'DRAFT' | 'APPROVED' | 'IN_PROGRESS' | 'TESTING' | 'DONE';
  priority: 'P0_BLOCKING' | 'P1_CORE' | 'P2_NICE_TO_HAVE';
  markdownPath: string;
}

export function parseSpecMarkdown(content: string, filename: string): ParsedSpec {
  const baseName = path.basename(filename, '.md');
  const specId = baseName.toUpperCase(); // ex: SPEC-001-AUTH

  const titleMatch = content.match(/^#\s+(?:\[?SPEC-[A-Z0-9-]+\]?(?:\s*[:—-]\s*)?)?(.*)$/m);
  const title = titleMatch ? titleMatch[1].trim() : specId;

  let theme = 'Général';
  if (specId.includes('AUTH')) theme = 'Authentification';
  else if (specId.includes('PAY')) theme = 'Paiements';
  else if (specId.includes('PWA') || specId.includes('OFFLINE')) theme = 'PWA & Hors-ligne';
  else if (specId.includes('DASH')) theme = 'Dashboard';
  else if (specId.includes('MEDIA') || specId.includes('R2')) theme = 'Médias & Stockage';

  const intentMatch = content.match(/##\s+(?:\d+\.\s*)?Intent\s*\n+([\s\S]*?)(?=\n##|\n$)/i);
  const summary = intentMatch ? intentMatch[1].trim() : title;

  const criteria: string[] = [];
  const dodMatch = content.match(/##\s+(?:\d+\.\s*)?(?:Critères d'acceptation|DoD|Exigences)\s*\n+([\s\S]*?)(?=\n##|\n$)/i);
  if (dodMatch) {
    const lines = dodMatch[1].split('\n');
    for (const line of lines) {
      const bullet = line.match(/^[-*]\s*(?:\[[ xX]\]\s*)?(.*)$/);
      if (bullet && bullet[1].trim()) {
        criteria.push(bullet[1].trim());
      } else if (/^\|/.test(line) && !/^\|[\s:-]+\|/.test(line) && !/ID\s*\|/i.test(line)) {
        const cols = line.split('|').map(c => c.trim()).filter(Boolean);
        if (cols.length >= 2) {
          criteria.push(`${cols[0]}: ${cols[1]}${cols[2] ? ` (${cols[2]})` : ''}`);
        }
      }
    }
  }

  let status: ParsedSpec['status'] = 'DRAFT';
  if (/Statut\s*[:]\s*(DONE)/i.test(content)) status = 'DONE';
  else if (/Statut\s*[:]\s*(TESTING)/i.test(content)) status = 'TESTING';
  else if (/Statut\s*[:]\s*(IN_PROGRESS)/i.test(content)) status = 'IN_PROGRESS';
  else if (/Statut\s*[:]\s*(APPROVED|READY)/i.test(content)) status = 'APPROVED';

  let priority: ParsedSpec['priority'] = 'P1_CORE';
  if (content.includes('P0_BLOCKING') || content.includes('BLOQUANT')) {
    priority = 'P0_BLOCKING';
  } else if (content.includes('P2_NICE_TO_HAVE')) {
    priority = 'P2_NICE_TO_HAVE';
  }

  return {
    id: specId,
    theme,
    title,
    summary,
    acceptanceCriteria: criteria.length > 0 ? criteria : ['Validation des exigences de la spec'],
    status,
    priority,
    markdownPath: filename,
  };
}

export function scanSpecsDirectory(specsDir = 'docs/specs'): ParsedSpec[] {
  if (!fs.existsSync(specsDir)) {
    return [];
  }

  const files = fs.readdirSync(specsDir).filter(f => f.endsWith('.md') && f.startsWith('SPEC-'));
  return files.map(file => {
    const fullPath = path.join(specsDir, file);
    const content = fs.readFileSync(fullPath, 'utf-8');
    return parseSpecMarkdown(content, fullPath);
  });
}

export type ScenarioCategory = 'nominal' | 'alternatif' | 'limite' | 'securite' | 'pwa-offline';
export type ScenarioTestLevel = 'unit' | 'integration' | 'harness' | 'e2e';
export type StepStatus = 'PENDING' | 'PASS' | 'FAIL' | 'NOT_APPLICABLE';
export type ScenarioVerdict = 'pending' | 'passed' | 'failed' | 'not_applicable';

export interface ParsedScenarioStep {
  step: number;
  action: string;
  expected: string;
  status: StepStatus;
  note?: string;
}

export interface ParsedScenario {
  id: string;
  specId: string | null;
  suiteId: string;
  title: string;
  purpose: string;
  category: ScenarioCategory;
  severity: 'critical' | 'major' | 'minor';
  testLevel: ScenarioTestLevel;
  requirementId: string | null;
  actor: string;
  preconditions: string;
  steps: ParsedScenarioStep[];
  expectedOutcome: string;
  verdict: ScenarioVerdict;
  notes: string;
  markdownPath: string;
}

const VALID_CATEGORIES = new Set<ScenarioCategory>([
  'nominal',
  'alternatif',
  'limite',
  'securite',
  'pwa-offline',
]);

const VALID_LEVELS = new Set<ScenarioTestLevel>(['unit', 'integration', 'harness', 'e2e']);

function extractField(block: string, label: string): string {
  const regex = new RegExp(`^[-*]\\s*\\*\\*${label}\\*\\*\\s*:\\s*(.+)$`, 'mi');
  const match = block.match(regex);
  return match ? match[1].replace(/`/g, '').trim() : '';
}

export function normalizeStepStatus(raw: string): StepStatus {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '_');
  if (cleaned === 'PASS' || cleaned === 'PASSED' || cleaned === 'OK') return 'PASS';
  if (cleaned === 'FAIL' || cleaned === 'FAILED' || cleaned === 'KO') return 'FAIL';
  if (cleaned === 'NOT_APPLICABLE' || cleaned === 'N/A' || cleaned === 'NA') return 'NOT_APPLICABLE';
  return 'PENDING';
}

export function formatStepStatusLabel(status: StepStatus): string {
  switch (status) {
    case 'PASS':
      return 'PASS';
    case 'FAIL':
      return 'FAIL';
    case 'NOT_APPLICABLE':
      return 'NOT APPLICABLE';
    default:
      return '—';
  }
}

export function computeScenarioVerdict(steps: Pick<ParsedScenarioStep, 'status'>[]): ScenarioVerdict {
  if (steps.length === 0) return 'pending';
  if (steps.some(s => s.status === 'FAIL')) return 'failed';
  if (steps.every(s => s.status === 'NOT_APPLICABLE')) return 'not_applicable';
  if (steps.some(s => s.status === 'PENDING')) return 'pending';
  return 'passed';
}

function parseStepTable(section: string): ParsedScenarioStep[] {
  const steps: ParsedScenarioStep[] = [];
  const lines = section.split('\n');

  for (const line of lines) {
    if (!line.trim().startsWith('|')) continue;
    const rawCols = line.split('|').slice(1, -1).map(c => c.trim());
    if (rawCols.length < 3) continue;
    if (/^[:\-\s]+$/.test(rawCols[0])) continue;
    const stepNum = Number.parseInt(rawCols[0], 10);
    if (Number.isNaN(stepNum)) continue;

    steps.push({
      step: stepNum,
      action: rawCols[1],
      expected: rawCols[2],
      status: normalizeStepStatus(rawCols[3] ?? ''),
    });
  }

  return steps;
}

export function parseScenariosMarkdown(content: string, filename: string): ParsedScenario[] {
  const baseName = path.basename(filename, '.md');
  const specLinkMatch = content.match(/SPEC-[A-Z0-9-]+/i);
  const specId = specLinkMatch ? specLinkMatch[0].toUpperCase() : null;
  const suiteId = baseName
    .replace(/^SCENARIOS-\d+-?/i, '')
    .toLowerCase() || 'general';

  const sections = content.split(/^###\s+/m).slice(1);
  const scenarios: ParsedScenario[] = [];

  for (const section of sections) {
    const firstLineEnd = section.indexOf('\n');
    const header = (firstLineEnd === -1 ? section : section.slice(0, firstLineEnd)).trim();
    const idTitleMatch = header.match(/^(TC-[A-Z0-9-]+)\s*[—:-]\s*(.+)$/i);
    if (!idTitleMatch) continue;

    const id = idTitleMatch[1].toUpperCase();
    const title = idTitleMatch[2].trim();

    // Format compact: **Méta** : `nominal` · `P0_BLOCKING` · `e2e` · `REQ-01`
    const metaLine = extractField(section, 'Méta');
    const metaParts = metaLine ? metaLine.split(/[·|]/).map(p => p.trim()) : [];

    const rawCategory = (metaParts[0] || extractField(section, 'Catégorie')).toLowerCase() as ScenarioCategory;
    const category: ScenarioCategory = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'nominal';

    const rawPriority = (metaParts[1] || extractField(section, 'Priorité')).toUpperCase();
    const severity: ParsedScenario['severity'] =
      rawPriority.includes('P0') ? 'critical' : rawPriority.includes('P2') ? 'minor' : 'major';

    const rawLevel = (metaParts[2] || extractField(section, 'Niveau')).toLowerCase() as ScenarioTestLevel;
    const testLevel: ScenarioTestLevel = VALID_LEVELS.has(rawLevel) ? rawLevel : 'harness';

    const requirementId = metaParts[3] || extractField(section, 'Exigence') || null;
    const purpose = extractField(section, 'Purpose') || extractField(section, 'Objectif') || title;
    const actor = extractField(section, 'Acteur') || 'utilisateur';
    const preconditions = extractField(section, 'Préconditions') || 'Aucune';
    const notes = extractField(section, 'Notes') || '';

    // 1. Parse tableau numéroté standard (# | Étape à suivre | Résultat espéré | Statut)
    let steps = parseStepTable(section);

    // 2. Fallback rétro-compatible si ancien format Gherkin présent
    if (steps.length === 0) {
      const stepMatches = section.matchAll(/^\s*[-*]\s*\*\*(Étant donné|Quand|Et|Alors)\*\*\s+(.+)$/gim);
      let idx = 1;
      for (const m of stepMatches) {
        steps.push({
          step: idx++,
          action: `${m[1]} ${m[2].trim()}`,
          expected: extractField(section, 'Résultat attendu') || 'Conforme à la spécification',
          status: 'PENDING',
        });
      }
    }

    const expectedOutcome =
      extractField(section, 'Résultat attendu') ||
      steps.map(s => s.expected).filter(Boolean).join(' ; ') ||
      purpose;

    const verdict = computeScenarioVerdict(steps);

    scenarios.push({
      id,
      specId,
      suiteId,
      title,
      purpose,
      category,
      severity,
      testLevel,
      requirementId,
      actor,
      preconditions,
      steps,
      expectedOutcome,
      verdict,
      notes: notes === '—' ? '' : notes,
      markdownPath: filename,
    });
  }

  return scenarios;
}

export function scanScenariosDirectory(testsDir = 'docs/tests'): ParsedScenario[] {
  if (!fs.existsSync(testsDir)) {
    return [];
  }

  const files = fs
    .readdirSync(testsDir)
    .filter(f => f.endsWith('.md') && f.startsWith('SCENARIOS-'));
  return files.flatMap(file => {
    const fullPath = path.join(testsDir, file);
    const content = fs.readFileSync(fullPath, 'utf-8');
    return parseScenariosMarkdown(content, fullPath);
  });
}

export function exportSpecToMarkdown(spec: ParsedSpec): string {
  const criteriaRows = spec.acceptanceCriteria
    .map((c, idx) => `| REQ-${String(idx + 1).padStart(2, '0')} | ${c.replace(/\|/g, '\\|')} | Validé dans /admin/test |`)
    .join('\n');

  return [
    `# [${spec.id}] ${spec.title}`,
    '',
    `> **Statut** : ${spec.status}`,
    `> **Priorité** : ${spec.priority}`,
    `> **Thématique** : ${spec.theme}`,
    '',
    '## Intent',
    spec.summary,
    '',
    '## Exigences',
    '| ID | Exigence | Critère de fin (DoD) |',
    '| --- | --- | --- |',
    criteriaRows,
  ].join('\n');
}

export function exportScenarioToMarkdown(scenario: ParsedScenario): string {
  const priority =
    scenario.severity === 'critical'
      ? 'P0_BLOCKING'
      : scenario.severity === 'minor'
        ? 'P2_NICE_TO_HAVE'
        : 'P1_CORE';

  const meta = [scenario.category, priority, scenario.testLevel, scenario.requirementId || 'REQ-01']
    .map(v => `\`${v}\``)
    .join(' · ');

  const rows = scenario.steps
    .map(
      s =>
        `| ${s.step} | ${s.action.replace(/\|/g, '\\|')} | ${s.expected.replace(/\|/g, '\\|')} | ${formatStepStatusLabel(s.status)} |`
    )
    .join('\n');

  const verdict = computeScenarioVerdict(scenario.steps).toUpperCase().replace('_', ' ');

  return [
    `### ${scenario.id} — ${scenario.title}`,
    `- **Purpose** : ${scenario.purpose}`,
    `- **Méta** : ${meta}`,
    `- **Acteur** : ${scenario.actor}`,
    `- **Préconditions** : ${scenario.preconditions}`,
    '',
    '| # | Étape à suivre | Résultat espéré | Statut |',
    '| :-: | --- | --- | :-: |',
    rows,
    '',
    `- **Verdict global** : \`${verdict}\``,
    `- **Notes** : ${scenario.notes || '—'}`,
  ].join('\n');
}

/**
 * Requêtes SQL standardisées pour permettre à l'IA ou à /admin/test & /admin/specs
 * de lire directement l'état complet depuis file:<projet>.local.db.
 */
export const AI_READ_QUERIES = {
  specsWithComments: `
    SELECT s.*,
      (SELECT COUNT(*) FROM qa_comments c WHERE c.entity_type = 'spec' AND c.entity_id = s.id AND c.resolved = 0) AS open_comments
    FROM project_specs s
    ORDER BY s.priority ASC, s.updated_at DESC
  `,
  scenariosWithLatestResults: `
    SELECT sc.*,
      r.status AS latest_status,
      r.steps_results_json AS latest_steps_results,
      r.notes AS latest_notes,
      r.issue_url AS latest_issue_url,
      r.executed_at AS latest_executed_at
    FROM qa_scenarios sc
    LEFT JOIN qa_results r ON r.id = (
      SELECT r2.id FROM qa_results r2
      WHERE r2.scenario_id = sc.id
      ORDER BY r2.executed_at DESC
      LIMIT 1
    )
    WHERE sc.is_active = 1
    ORDER BY sc.suite_id ASC, sc.display_order ASC, sc.id ASC
  `,
  openComments: `
    SELECT * FROM qa_comments
    WHERE resolved = 0
    ORDER BY requires_human_validation DESC, created_at DESC
  `,
} as const;
