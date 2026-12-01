-- =============================================================================
-- Schéma Cockpit Spécifications & QA (Turso / libSQL / SQLite local)
-- Living Documentation, /admin/specs & /admin/test, lecture directe IA
-- =============================================================================

-- 1. Spécifications & Tâches produit (/admin/specs — Kanban & Liste)
CREATE TABLE IF NOT EXISTS project_specs (
  id TEXT PRIMARY KEY,                 -- ex: 'SPEC-001', 'SPEC-AUTH-001'
  theme TEXT NOT NULL,                 -- ex: 'Authentification', 'Paiements', 'Offline PWA'
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  acceptance_criteria TEXT NOT NULL,   -- JSON array: ["OTP recu en < 30s", "Session persistante 30j"]
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT', 'APPROVED', 'IN_PROGRESS', 'TESTING', 'DONE')),
  priority TEXT NOT NULL DEFAULT 'P1_CORE' CHECK(priority IN ('P0_BLOCKING', 'P1_CORE', 'P2_NICE_TO_HAVE')),
  assigned_to TEXT DEFAULT 'lead-dev', -- 'human', 'lead-dev', 'integrations', 'ops-quality'
  markdown_path TEXT,                  -- ex: 'docs/specs/SPEC-001-auth.md'
  human_validated INTEGER DEFAULT 0,   -- 1 = validée par l'humain (modification IA bloquée sans accord)
  notes TEXT,                          -- Synthèse rapide / annotations
  completed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. Thématiques / Suites de tests (/admin/test)
CREATE TABLE IF NOT EXISTS qa_suites (
  id TEXT PRIMARY KEY,                 -- ex: 'auth', 'payment', 'pwa-offline', 'r2-storage'
  title TEXT NOT NULL,                 -- ex: 'Authentification & Sessions'
  description TEXT,
  display_order INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Scénarios / Test Cases (/admin/test — format Purpose + tableau d'étapes numérotées)
CREATE TABLE IF NOT EXISTS qa_scenarios (
  id TEXT PRIMARY KEY,                 -- ex: 'TC-PAY-01', 'TC-AUTH-01'
  suite_id TEXT NOT NULL REFERENCES qa_suites(id) ON DELETE CASCADE,
  spec_id TEXT REFERENCES project_specs(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  purpose TEXT NOT NULL,               -- Objectif métier/sécurité vérifié par le test case
  description TEXT NOT NULL DEFAULT '',-- Résumé complémentaire (rétro-compatibilité)
  category TEXT NOT NULL DEFAULT 'nominal' CHECK(category IN ('nominal', 'alternatif', 'limite', 'securite', 'pwa-offline')),
  severity TEXT NOT NULL DEFAULT 'major' CHECK(severity IN ('critical', 'major', 'minor')),
  test_level TEXT NOT NULL DEFAULT 'harness' CHECK(test_level IN ('unit', 'integration', 'harness', 'e2e')),
  requirement_id TEXT,                 -- ex: 'REQ-01', 'EDGE-01', 'RBAC', 'PWA'
  actor TEXT DEFAULT 'utilisateur',    -- Compte de test issu de docs/credentials.md
  preconditions TEXT,                  -- État initial requis (base locale, fixtures, réseau)
  steps_json TEXT NOT NULL DEFAULT '[]', -- JSON array: [{"step":1,"action":"...","expected":"..."}]
  expected_outcome TEXT NOT NULL DEFAULT '', -- Synthèse attendue (rétro-compatibilité)
  test_payload TEXT,                   -- JSON des fixtures d'essai pour le formulaire de simulation
  markdown_path TEXT,                  -- ex: 'docs/tests/SCENARIOS-001-auth.md'
  human_validated INTEGER DEFAULT 0,   -- 1 = validé par l'humain (modification IA bloquée sans accord)
  display_order INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,         -- 1 = actif, 0 = archivé (historique préservé)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 4. Campagnes d'exécution (Runs de validation)
CREATE TABLE IF NOT EXISTS qa_runs (
  id TEXT PRIMARY KEY,                 -- UUID v4
  version_git TEXT NOT NULL,           -- Commit SHA, branche ou tag SemVer
  environment TEXT NOT NULL DEFAULT 'local' CHECK(environment IN ('local', 'staging', 'preview')),
  executed_by TEXT NOT NULL,           -- 'human', 'ops-quality', 'lead-dev'
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress', 'completed')),
  summary_stats TEXT,                  -- JSON cache: {"total":12,"passed":10,"failed":1,"not_applicable":1,"pending":0}
  started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME
);

-- 5. Résultats individuels par Test Case et par étape dans un run
CREATE TABLE IF NOT EXISTS qa_results (
  id TEXT PRIMARY KEY,                 -- UUID v4
  run_id TEXT NOT NULL REFERENCES qa_runs(id) ON DELETE CASCADE,
  scenario_id TEXT NOT NULL REFERENCES qa_scenarios(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'passed', 'failed', 'not_applicable', 'skipped')),
  steps_results_json TEXT NOT NULL DEFAULT '[]', -- JSON array: [{"step":1,"status":"PASS"|"FAIL"|"NOT_APPLICABLE"|"PENDING","note":"...","issueUrl":"..."}]
  notes TEXT,                          -- Synthèse globale, observé ou motif N/A
  issue_url TEXT,                      -- Lien Issue GitHub obligatoire si FAIL bloquant (P0_BLOCKING)
  error_payload TEXT,                  -- Trace d'erreur / payload reçue
  duration_ms INTEGER,
  executed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(run_id, scenario_id)
);

-- 6. Commentaires & questions Humain ↔ IA (lus directement par l'IA dans <projet>.local.db)
CREATE TABLE IF NOT EXISTS qa_comments (
  id TEXT PRIMARY KEY,                 -- UUID v4
  entity_type TEXT NOT NULL CHECK(entity_type IN ('spec', 'scenario')),
  entity_id TEXT NOT NULL,             -- ex: 'SPEC-001' ou 'TC-PAY-01'
  step_number INTEGER,                 -- Optionnel : numéro d'étape concerné sur un TC
  author TEXT NOT NULL,                -- 'human', 'lead-dev', 'ops-quality', 'integrations'
  body TEXT NOT NULL,                  -- Commentaire, retour QA ou question IA
  requires_human_validation INTEGER DEFAULT 0, -- 1 = proposition/question IA bloquante en attente d'accord humain
  resolved INTEGER DEFAULT 0,          -- 0 = ouvert, 1 = résolu / validé
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 7. Journal d'activité (Audit & Changelog automatique)
CREATE TABLE IF NOT EXISTS qa_activity_log (
  id TEXT PRIMARY KEY,                 -- UUID v4
  entity_type TEXT NOT NULL,           -- 'spec', 'scenario', 'run', 'comment'
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,                -- 'created', 'status_changed', 'step_tested', 'updated', 'commented'
  author TEXT NOT NULL,                -- 'human' ou nom de l'agent
  details TEXT,                        -- JSON description
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Index pour performance optimale sur mobile et requêtes IA
CREATE INDEX IF NOT EXISTS idx_project_specs_status ON project_specs(status);
CREATE INDEX IF NOT EXISTS idx_project_specs_theme ON project_specs(theme);
CREATE INDEX IF NOT EXISTS idx_qa_scenarios_suite ON qa_scenarios(suite_id);
CREATE INDEX IF NOT EXISTS idx_qa_scenarios_spec ON qa_scenarios(spec_id);
CREATE INDEX IF NOT EXISTS idx_qa_results_run ON qa_results(run_id);
CREATE INDEX IF NOT EXISTS idx_qa_results_status ON qa_results(status);
CREATE INDEX IF NOT EXISTS idx_qa_comments_entity ON qa_comments(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_qa_comments_open ON qa_comments(resolved, requires_human_validation);
