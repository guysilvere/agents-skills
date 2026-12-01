import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';

/**
 * Page serveur /admin/specs — liée directement à la base locale file:<projet>.local.db
 * Remplacer `db` par le client libSQL du projet (ex: `$lib/server/db`).
 */
export const load: PageServerLoad = async ({ locals, url }) => {
  const isLocalHost =
    url.hostname.endsWith('.test') ||
    url.hostname.endsWith('.local') ||
    url.hostname === 'localhost';

  if (process.env.NODE_ENV === 'production' && !isLocalHost && !locals.user?.isSuperAdmin) {
    throw error(404, 'Page non trouvée');
  }

  // Exemple d'interrogation libSQL sur <projet>.local.db :
  // const specs = (await db.execute('SELECT * FROM project_specs ORDER BY priority ASC, updated_at DESC')).rows;
  // const comments = (await db.execute("SELECT * FROM qa_comments WHERE entity_type = 'spec' ORDER BY created_at DESC")).rows;

  return {
    specs: [] as Array<{
      id: string;
      theme: string;
      title: string;
      summary: string;
      acceptance_criteria: string[];
      status: 'DRAFT' | 'APPROVED' | 'IN_PROGRESS' | 'TESTING' | 'DONE';
      priority: 'P0_BLOCKING' | 'P1_CORE' | 'P2_NICE_TO_HAVE';
      assigned_to: string;
      markdown_path: string | null;
      human_validated: number;
      notes: string | null;
      scenarios_count?: number;
    }>,
    comments: [] as Array<{
      id: string;
      entity_id: string;
      author: string;
      body: string;
      requires_human_validation: number;
      resolved: number;
      created_at: string;
    }>,
  };
};
