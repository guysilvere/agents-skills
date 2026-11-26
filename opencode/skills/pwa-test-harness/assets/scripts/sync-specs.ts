/**
 * sync-specs.ts — Ingestion des fichiers Markdown docs/specs/*.md dans Turso/SQLite
 * 
 * Usage:
 *   npx tsx sync-specs.ts [--dry-run]
 */

import fs from 'node:fs';
import path from 'node:path';

export interface ParsedSpec {
  id: string;
  theme: string;
  title: string;
  summary: string;
  acceptanceCriteria: string[];
  status: 'DRAFT' | 'READY' | 'IN_PROGRESS' | 'TESTING' | 'DONE';
  priority: 'P0_BLOCKING' | 'P1_CORE' | 'P2_NICE_TO_HAVE';
}

export function parseSpecMarkdown(content: string, filename: string): ParsedSpec {
  const baseName = path.basename(filename, '.md');
  const specId = baseName.toUpperCase(); // ex: SPEC-AUTH-001

  // Extraction du titre (# Titre)
  const titleMatch = content.match(/^#\s+(?:SPEC-[A-Z0-9]+(?:\s*:\s*)?)?(.*)$/m);
  const title = titleMatch ? titleMatch[1].trim() : specId;

  // Extraction de la thématique
  let theme = 'Général';
  if (specId.includes('AUTH')) theme = 'Authentification';
  else if (specId.includes('PAY')) theme = 'Paiements';
  else if (specId.includes('PWA') || specId.includes('OFFLINE')) theme = 'PWA & Hors-ligne';
  else if (specId.includes('DASH')) theme = 'Dashboard';
  else if (specId.includes('MEDIA') || specId.includes('R2')) theme = 'Médias & Stockage';

  // Extraction du résumé / intent
  const intentMatch = content.match(/##\s+Intent\s*\n+([\s\S]*?)(?=\n##|\n$)/i);
  const summary = intentMatch ? intentMatch[1].trim() : title;

  // Extraction des critères d'acceptation (DoD / Exigences)
  const criteria: string[] = [];
  const dodMatch = content.match(/##\s+(?:Critères d'acceptation|DoD|Exigences)\s*\n+([\s\S]*?)(?=\n##|\n$)/i);
  if (dodMatch) {
    const lines = dodMatch[1].split('\n');
    for (const line of lines) {
      const bullet = line.match(/^[-*]\s*(?:\[[ xX]\]\s*)?(.*)$/);
      if (bullet && bullet[1].trim()) {
        criteria.push(bullet[1].trim());
      }
    }
  }

  // Statut déduit
  let status: ParsedSpec['status'] = 'READY';
  if (content.includes('Statut: DONE') || content.includes('Status: DONE')) {
    status = 'DONE';
  } else if (content.includes('Statut: IN_PROGRESS')) {
    status = 'IN_PROGRESS';
  }

  // Priorité déduite
  let priority: ParsedSpec['priority'] = 'P1_CORE';
  if (content.includes('P0') || content.includes('BLOQUANT')) {
    priority = 'P0_BLOCKING';
  } else if (content.includes('P2') || content.includes('NICE_TO_HAVE')) {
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
    return parseSpecMarkdown(content, file);
  });
}

export type ScenarioCategory = 'nominal' | 'alternatif' | 'limite' | 'securite' | 'pwa-offline';
export type ScenarioTestLevel = 'unit' | 'integration' | 'harness' | 'e2e';

export interface ParsedScenario {
  id: string;
  specId: string | null;
  suiteId: string;
  title: string;
  category: ScenarioCategory;
  severity: 'critical' | 'major' | 'minor';
  testLevel: ScenarioTestLevel;
  actor: string;
  preconditions: string;
  steps: string[];
  expectedOutcome: string;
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

    const rawCategory = extractField(section, 'Catégorie').toLowerCase() as ScenarioCategory;
    const category: ScenarioCategory = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'nominal';

    const rawPriority = extractField(section, 'Priorité').toUpperCase();
    const severity: ParsedScenario['severity'] =
      rawPriority.includes('P0') ? 'critical' : rawPriority.includes('P2') ? 'minor' : 'major';

    const rawLevel = extractField(section, 'Niveau').toLowerCase() as ScenarioTestLevel;
    const testLevel: ScenarioTestLevel = VALID_LEVELS.has(rawLevel) ? rawLevel : 'harness';

    const actor = extractField(section, 'Acteur') || 'utilisateur';
    const preconditions = extractField(section, 'Préconditions') || 'Aucune';
    const expectedOutcome = extractField(section, 'Résultat attendu') || 'Conforme aux étapes Gherkin';

    const steps: string[] = [];
    const stepMatches = section.matchAll(/^\s*[-*]\s*\*\*(Étant donné|Quand|Et|Alors)\*\*\s+(.+)$/gim);
    for (const m of stepMatches) {
      steps.push(`${m[1]} ${m[2].trim()}`);
    }

    scenarios.push({
      id,
      specId,
      suiteId,
      title,
      category,
      severity,
      testLevel,
      actor,
      preconditions: `[${actor}] ${preconditions}`,
      steps,
      expectedOutcome,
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
    return parseScenariosMarkdown(content, file);
  });
}
