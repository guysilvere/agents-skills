---
name: pwa-test-harness
description: Cockpit digitalise de specifications (/admin/specs) et banc de tests QA (/admin/test) lies a la base locale SQLite/Turso. Format Test Case Purpose + tableau d'etapes numerotees (PASS/FAIL/NOT APPLICABLE), lecture directe DB par l'IA et jalon humain bloquant avant modification.
license: MIT
compatibility: opencode, antigravity, claude
metadata:
  audience: lead-dev
  domain: architecture
---

# pwa-test-harness

## Ce que je fais
- Digitalise les spécifications (`/admin/specs`, vues Kanban + Liste) et les tests QA (`/admin/test`, tableau numéroté interactif) sur **chaque projet**, liés directement à la base locale `file:<projet>.local.db`.
- Maintient la **double source synchronisée** : fichiers Markdown (`docs/specs/SPEC-XXX-*.md`, `docs/tests/SCENARIOS-XXX-*.md`) **et** base locale `<projet>.local.db` (jamais l'un sans l'autre).
- Permet à l'IA de **lire directement la base locale** (specs, Test Cases, résultats par étape, commentaires humains) pendant la conception et le développement.
- Impose un **jalon bloquant (`⛔ STOP`)** avant toute modification par l'IA d'une Spec ou d'un Test Case existant.

## Création systématique (Phase 4 → ouverture Phase 5)
- Sur **tout projet PWA / SaaS**, initialiser systématiquement le cockpit digitalisé (aucun blocage manuel préalable) :
  1. **Phase 4 (Données)** : appliquer le schéma SQL `assets/schemas/harness.sql` dans `file:<projet>.local.db` avec `docs/DATABASE.md`.
  2. **Ouverture Phase 5 (avant `SPEC-001`)** : monter `/admin/specs` (`assets/templates/routes/admin-specs/`) — vues Kanban + Liste (`DRAFT → APPROVED → IN_PROGRESS → TESTING → DONE`), critères DoD, commentaires Humain ↔ IA, lien vers `/admin/test?spec=SPEC-XXX`.
  3. **Ouverture Phase 5 (avant `SCENARIOS-001`)** : monter `/admin/test` (`assets/templates/routes/admin-test/`) — rédaction de Test Cases, tableau numéroté d'étapes avec statuts 1-clic, notes inline, campagnes (`qa_runs`), compteurs `P0`/`P1`, commentaires Humain ↔ IA.
  4. Synchroniser `docs/specs/` et `docs/tests/` avec `<projet>.local.db` via `assets/scripts/sync-specs.ts`.

## Format obligatoire des Test Cases (`docs/tests/SCENARIOS-XXX-<nom>.md` & `/admin/test`)
- Couvrent obligatoirement les **5 familles Agile PWA** : `nominal`, `alternatif`, `limite`, `securite` (RBAC/Anti-IDOR), `pwa-offline` (Offline + mobile `390×844`).
- Chaque Test Case (`TC-<DOMAINE>-NN`) contient :
  - **Purpose** : 1 à 2 phrases expliquant l'objectif métier ou sécurité vérifié.
  - **Méta** : `Catégorie` · `Priorité` (`P0_BLOCKING` / `P1_CORE` / `P2_NICE_TO_HAVE`) · `Niveau` (`unit` / `integration` / `harness` / `e2e`) · `Exigence` (`REQ-XX`).
  - **Acteur** (`docs/credentials.md`) & **Préconditions**.
  - **Tableau numéroté 4 colonnes** : `| # | Étape à suivre | Résultat espéré | Statut |`.
  - **Statuts par étape** : `—` (non exécuté) · `PASS` · `FAIL` (observé + lien Issue GitHub si `P0_BLOCKING`) · `NOT APPLICABLE` (motif obligatoire en note).
  - **Verdict global auto-calculé** : `FAIL` si ≥ 1 étape `FAIL` · `PASS` si toutes les étapes applicables sont `PASS` · `NOT APPLICABLE` si toutes `NOT APPLICABLE` · sinon `PENDING`.

## Lecture directe de `<projet>.local.db` par l'IA
- Pendant la conception, le développement et le debug, l'IA **lit directement** `<projet>.local.db` (via `sqlite3` / client libSQL / `GET /admin/test` & `GET /admin/specs` / `AI_READ_QUERIES` dans `sync-specs.ts`) pour consulter :
  - Les specs (`project_specs`) et les commentaires ouverts (`qa_comments` où `entity_type = 'spec'`).
  - Les Test Cases (`qa_scenarios`), les résultats détaillés par étape (`qa_results.steps_results_json`), les notes d'échec et les commentaires humains (`qa_comments` où `entity_type = 'scenario'`).
- Ne jamais demander à l'utilisateur de recopier des résultats ou commentaires déjà présents dans `<projet>.local.db`.

## Garde-fou IA bloquant avant modification (`⛔ STOP`)
- L'IA **peut** proposer l'ajout ou la mise à jour d'une Spec ou d'un Test Case (et enregistrer une question dans `qa_comments` avec `requires_human_validation = 1`).
- **Règle bloquante absolue** : avant de modifier une Spec (`project_specs` / `SPEC-XXX.md`) ou un Test Case (`qa_scenarios` / `SCENARIOS-XXX.md`) existant ou validé (`human_validated = 1`), l'IA **DOIT** :
  1. Poser ses questions ou présenter le diff précis proposé à l'utilisateur.
  2. **S'arrêter (`⛔ STOP`)** et attendre une validation humaine explicite.
  3. Sans réponse humaine explicite, **aucune écriture** en base ni dans le fichier Markdown n'est autorisée.

## Écriture atomique DB locale + Markdown
- **Structure (Specs & Test Cases)** : toute création ou modification (via `/admin/specs`, `/admin/test` ou par l'IA après validation) met à jour **de façon atomique** `<projet>.local.db` **et** le fichier Markdown versionné (`docs/specs/SPEC-XXX-<nom>.md` / `docs/tests/SCENARIOS-XXX-<nom>.md`). Zéro écrasement, zéro perte.
- **Exécution QA** : les résultats par étape (`PASS`/`FAIL`/`NOT APPLICABLE`), campagnes (`qa_runs`) et commentaires (`qa_comments`) vivent dans `<projet>.local.db` (avec export Markdown à la demande).

## Sécurité & Contrôle d'accès
- Libre en local (`https://<projet>.test/admin/test` et `/admin/specs`) ; en production, protégé par vérification applicative `locals.user?.isSuperAdmin` (`404` sinon) — Turso sans RLS.
- Jamais de secret ni de mot de passe de production dans la base locale ou les fichiers Markdown.

## Fichiers fournis (assets)
- `assets/schemas/harness.sql` : schéma SQL (`project_specs`, `qa_suites`, `qa_scenarios`, `qa_runs`, `qa_results`, `qa_comments`, `qa_activity_log`).
- `assets/templates/SCENARIOS-XXX.md` : template tabulaire des Test Cases (5 familles Agile).
- `assets/scripts/sync-specs.ts` : parseur/exporteur bidirectionnel Markdown ↔ DB (`exportSpecToMarkdown`, `exportScenarioToMarkdown`) + `AI_READ_QUERIES`.
- `assets/templates/routes/admin-test/` : page SvelteKit `/admin/test` (`+page.svelte`, `+page.server.ts`, `+server.ts`).
- `assets/templates/routes/admin-specs/` : page SvelteKit `/admin/specs` (`+page.svelte`, `+page.server.ts`, `+server.ts`).
