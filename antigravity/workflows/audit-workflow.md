---
name: audit-workflow
description: Audite la conformité documentaire et l'ordre d'exécution du workflow (Phases 0→10) sur le projet courant via ops-quality.
---

# Audit Workflow & Documentation (/audit-workflow)

Contrôle que toute la documentation prévue dans `WORKFLOW.md` est bien rédigée, disponible et que les phases 0 → 10 s'exécutent dans le bon ordre.

## Étape 1 — Audit déterministe (0 token)

Exécute :
```bash
node ~/Projets/agents-skills/scripts/audit-workflow.mjs .
```

## Étape 2 — Analyse ciblée par `ops-quality` (uniquement si anomalie)

Si le verdict est `⚠️ WARN` ou `⛔ BLOCKER`, vérifie uniquement les points signalés :
- **Ordre des phases** : aucun code métier dans `src/` sans `docs/CADRAGE.md`, `docs/BLUEPRINT.md`, `docs/DATABASE.md` et au moins une `SPEC-XXX`.
- **Cockpit Specs & Tests digitalisés** : `/admin/specs` et `/admin/test` présents dès ouverture Phase 5, `SCENARIOS-*.md` au format tabulaire (`Purpose` + `# | Étape | Résultat | Statut`), cohérence avec `<projet>.local.db`.
- **Hygiène & sécurité** : `docs/credentials.md` et `*.local.db` exclus dans `.gitignore` et non suivis par Git, branche `testing`, Conventional Commits.

## Étape 3 — Livrable

Livre un rapport court (`✅ CONFORME` / `⚠️ DÉRIVES` / `⛔ BLOQUANTS`) avec corrections priorisées et chemins exacts. Ne corrige pas le code : signale pour `lead-dev`.
