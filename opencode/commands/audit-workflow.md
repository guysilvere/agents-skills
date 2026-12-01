---
description: Audite la conformité documentaire et l'ordre d'exécution du workflow (Phases 0→10) sur le projet courant via ops-quality.
agent: ops-quality
---

Exécute un audit complet de conformité documentaire et d'ordre du workflow sur le projet courant ($ARGUMENTS) :

1. Lance d'abord le moteur déterministe (0 token) :
   `node ~/Projets/agents-skills/scripts/audit-workflow.mjs . --json`
2. Si des anomalies sont relevées (`BLOCKER` ou `WARN`), inspecte uniquement les fichiers/dossiers en cause :
   - Ordre des phases (`docs/CADRAGE.md`, `docs/BLUEPRINT.md`, `docs/DESIGN_SYSTEM.md`, `docs/DATABASE.md`, `docs/specs/SPEC-*.md`, `docs/tests/SCENARIOS-*.md`, `docs/RUNBOOK.md`).
   - Présence des routes digitalisées `/admin/specs` et `/admin/test` + synchronisation avec `<projet>.local.db`.
   - Respect du format tabulaire des Test Cases (`Purpose` + `# | Étape à suivre | Résultat espéré | Statut`).
   - Hygiène Git & sécurité (`.gitignore` sur `docs/credentials.md` et `*.local.db`, branche `testing`, Conventional Commits).
3. Livre un rapport court au format fixe (`✅` / `⚠️` / `⛔`) avec corrections priorisées et chemins exacts. Ne modifie aucun fichier de code ou de doc — signale uniquement.
