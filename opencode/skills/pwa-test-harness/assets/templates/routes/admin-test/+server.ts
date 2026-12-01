import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { z } from 'zod';

const stepStatusSchema = z.enum(['PENDING', 'PASS', 'FAIL', 'NOT_APPLICABLE']);

const createScenarioSchema = z.object({
  id: z.string().regex(/^TC-[A-Z0-9-]+$/i),
  suite_id: z.string().min(1),
  spec_id: z.string().nullable().optional(),
  title: z.string().min(3),
  purpose: z.string().min(5),
  category: z.enum(['nominal', 'alternatif', 'limite', 'securite', 'pwa-offline']),
  severity: z.enum(['critical', 'major', 'minor']),
  test_level: z.enum(['unit', 'integration', 'harness', 'e2e']),
  requirement_id: z.string().nullable().optional(),
  actor: z.string().min(1),
  preconditions: z.string().default('Aucune'),
  steps: z.array(
    z.object({
      step: z.number().int().positive(),
      action: z.string().min(2),
      expected: z.string().min(2),
    })
  ).min(1),
});

const recordStepSchema = z.object({
  run_id: z.string().min(1),
  scenario_id: z.string().min(1),
  steps_results: z.array(
    z.object({
      step: z.number().int().positive(),
      status: stepStatusSchema,
      note: z.string().optional(),
      issueUrl: z.string().url().optional().or(z.literal('')),
    })
  ),
  notes: z.string().optional(),
  issue_url: z.string().url().optional().or(z.literal('')),
});

const addCommentSchema = z.object({
  entity_id: z.string().min(1),
  step_number: z.number().int().positive().nullable().optional(),
  author: z.enum(['human', 'lead-dev', 'ops-quality', 'integrations']).default('human'),
  body: z.string().min(2),
  requires_human_validation: z.boolean().default(false),
});

function assertAccess(locals: App.Locals, url: URL) {
  const isLocal =
    url.hostname.endsWith('.test') ||
    url.hostname.endsWith('.local') ||
    url.hostname === 'localhost';
  if (process.env.NODE_ENV === 'production' && !isLocal && !locals.user?.isSuperAdmin) {
    throw error(403, 'Accès refusé');
  }
}

export function computeVerdict(
  steps: Array<{ status: 'PENDING' | 'PASS' | 'FAIL' | 'NOT_APPLICABLE' }>
): 'pending' | 'passed' | 'failed' | 'not_applicable' {
  if (steps.length === 0) return 'pending';
  if (steps.some(s => s.status === 'FAIL')) return 'failed';
  if (steps.every(s => s.status === 'NOT_APPLICABLE')) return 'not_applicable';
  if (steps.some(s => s.status === 'PENDING')) return 'pending';
  return 'passed';
}

/**
 * GET /admin/test — Snapshot JSON exploitable par l'UI et directement par l'IA
 * (scénarios, résultats par étape, notes et commentaires ouverts depuis <projet>.local.db).
 */
export const GET: RequestHandler = async ({ locals, url }) => {
  assertAccess(locals, url);

  // Remplacer par des requêtes libSQL réelles sur file:<projet>.local.db
  return json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    suites: [],
    scenarios: [],
    activeRun: null,
    openComments: [],
  });
};

/**
 * POST /admin/test — Mutations validées par Zod sur <projet>.local.db
 * Actions : create_scenario | record_step_status | add_comment | start_run | resolve_comment
 */
export const POST: RequestHandler = async ({ request, locals, url }) => {
  assertAccess(locals, url);

  const body = await request.json();
  const { action, payload } = body ?? {};

  if (action === 'create_scenario') {
    const parsed = createScenarioSchema.safeParse(payload);
    if (!parsed.success) {
      return json({ error: 'Payload invalide', details: parsed.error.flatten() }, { status: 400 });
    }
    // Écriture atomique : INSERT INTO qa_scenarios (...) + mise à jour docs/tests/SCENARIOS-*.md (via exportScenarioToMarkdown)
    return json({ success: true, action, scenario: parsed.data }, { status: 201 });
  }

  if (action === 'record_step_status') {
    const parsed = recordStepSchema.safeParse(payload);
    if (!parsed.success) {
      return json({ error: 'Payload invalide', details: parsed.error.flatten() }, { status: 400 });
    }
    const verdict = computeVerdict(parsed.data.steps_results);
    // UPSERT INTO qa_results (run_id, scenario_id, status, steps_results_json, notes, issue_url) ...
    return json({ success: true, action, verdict, updated_at: new Date().toISOString() });
  }

  if (action === 'add_comment') {
    const parsed = addCommentSchema.safeParse(payload);
    if (!parsed.success) {
      return json({ error: 'Commentaire invalide', details: parsed.error.flatten() }, { status: 400 });
    }
    // INSERT INTO qa_comments (...) VALUES (...)
    return json({ success: true, action, comment: parsed.data }, { status: 201 });
  }

  if (action === 'start_run') {
    // INSERT INTO qa_runs (...) VALUES (...)
    return json({ success: true, action, run_id: crypto.randomUUID() }, { status: 201 });
  }

  return json({ error: `Action inconnue : ${String(action)}` }, { status: 400 });
};
