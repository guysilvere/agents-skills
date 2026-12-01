import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';

export interface StepDefinition {
  step: number;
  action: string;
  expected: string;
}

export interface StepResult {
  step: number;
  status: 'PENDING' | 'PASS' | 'FAIL' | 'NOT_APPLICABLE';
  note?: string;
  issueUrl?: string;
}

/**
 * Page serveur /admin/test — liée directement à la base locale file:<projet>.local.db
 * Remplacer `db` par le client libSQL du projet (ex: `$lib/server/db`).
 */
export const load: PageServerLoad = async ({ locals, url }) => {
  // Sécurité : libre en local (.test/.local), réservé au Super Admin en production
  const isLocalHost =
    url.hostname.endsWith('.test') ||
    url.hostname.endsWith('.local') ||
    url.hostname === 'localhost';

  if (process.env.NODE_ENV === 'production' && !isLocalHost && !locals.user?.isSuperAdmin) {
    throw error(404, 'Page non trouvée');
  }

  // Exemple d'interrogation libSQL sur <projet>.local.db :
  // const suites = (await db.execute('SELECT * FROM qa_suites ORDER BY display_order ASC')).rows;
  // const scenarios = (await db.execute('SELECT * FROM qa_scenarios WHERE is_active = 1 ORDER BY display_order ASC, id ASC')).rows;
  // const latestRun = (await db.execute('SELECT * FROM qa_runs ORDER BY started_at DESC LIMIT 1')).rows[0] ?? null;
  // const results = latestRun
  //   ? (await db.execute({ sql: 'SELECT * FROM qa_results WHERE run_id = ?', args: [latestRun.id] })).rows
  //   : [];
  // const comments = (await db.execute("SELECT * FROM qa_comments WHERE entity_type = 'scenario' ORDER BY created_at DESC")).rows;

  return {
    specFilter: url.searchParams.get('spec') || 'all',
    activeRun: null as { id: string; version_git: string; started_at: string } | null,
    suites: [] as Array<{ id: string; title: string; description?: string }>,
    scenarios: [] as Array<{
      id: string;
      suite_id: string;
      spec_id: string | null;
      title: string;
      purpose: string;
      category: string;
      severity: 'critical' | 'major' | 'minor';
      test_level: string;
      requirement_id: string | null;
      actor: string;
      preconditions: string;
      steps: StepDefinition[];
      stepResults: StepResult[];
      verdict: 'pending' | 'passed' | 'failed' | 'not_applicable';
      notes: string;
      issue_url: string;
      human_validated: number;
    }>,
    comments: [] as Array<{
      id: string;
      entity_id: string;
      step_number: number | null;
      author: string;
      body: string;
      requires_human_validation: number;
      resolved: number;
      created_at: string;
    }>,
  };
};
