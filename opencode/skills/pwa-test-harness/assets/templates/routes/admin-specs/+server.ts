import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { z } from 'zod';

const createSpecSchema = z.object({
  id: z.string().regex(/^SPEC-[A-Z0-9-]+$/i),
  theme: z.string().min(2),
  title: z.string().min(3),
  summary: z.string().min(5),
  acceptance_criteria: z.array(z.string().min(2)).min(1),
  status: z.enum(['DRAFT', 'APPROVED', 'IN_PROGRESS', 'TESTING', 'DONE']).default('DRAFT'),
  priority: z.enum(['P0_BLOCKING', 'P1_CORE', 'P2_NICE_TO_HAVE']).default('P1_CORE'),
  assigned_to: z.string().default('lead-dev'),
  markdown_path: z.string().nullable().optional(),
});

const updateStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(['DRAFT', 'APPROVED', 'IN_PROGRESS', 'TESTING', 'DONE']),
});

const addCommentSchema = z.object({
  entity_id: z.string().min(1),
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

/**
 * GET /admin/specs — Snapshot JSON exploitable par l'UI et directement par l'IA
 * (specs, critères DoD et commentaires ouverts depuis <projet>.local.db).
 */
export const GET: RequestHandler = async ({ locals, url }) => {
  assertAccess(locals, url);

  return json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    specs: [],
    openComments: [],
  });
};

/**
 * POST /admin/specs — Mutations validées par Zod sur <projet>.local.db
 * Actions : create_spec | update_status | add_comment
 */
export const POST: RequestHandler = async ({ request, locals, url }) => {
  assertAccess(locals, url);

  const body = await request.json();
  const { action, payload } = body ?? {};

  if (action === 'create_spec') {
    const parsed = createSpecSchema.safeParse(payload);
    if (!parsed.success) {
      return json({ error: 'Payload invalide', details: parsed.error.flatten() }, { status: 400 });
    }
    // Écriture atomique : INSERT INTO project_specs (...) + écriture/maj docs/specs/<id>.md (via exportSpecToMarkdown)
    return json({ success: true, action, spec: parsed.data }, { status: 201 });
  }

  if (action === 'update_status') {
    const parsed = updateStatusSchema.safeParse(payload);
    if (!parsed.success) {
      return json({ error: 'Statut invalide', details: parsed.error.flatten() }, { status: 400 });
    }
    // UPDATE project_specs SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    return json({ success: true, action, ...parsed.data });
  }

  if (action === 'add_comment') {
    const parsed = addCommentSchema.safeParse(payload);
    if (!parsed.success) {
      return json({ error: 'Commentaire invalide', details: parsed.error.flatten() }, { status: 400 });
    }
    // INSERT INTO qa_comments (entity_type, ...) VALUES ('spec', ...)
    return json({ success: true, action, comment: parsed.data }, { status: 201 });
  }

  return json({ error: `Action inconnue : ${String(action)}` }, { status: 400 });
};
