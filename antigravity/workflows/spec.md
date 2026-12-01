---
name: spec
description: Génère ou met à jour une spécification fonctionnelle (docs/specs/SPEC-XXX.md) et la synchronise dans /admin/specs (DB locale).
---

# Spécification fonctionnelle (SPEC-XXX)

Crée ou mets à jour la spec unitaire de la fonctionnalité demandée en maintenant la synchro Markdown ↔ DB locale (`/admin/specs`).

## Étape 1 — Template & Lecture DB locale

1. Charge les skills `pwa-developpement` et `pwa-test-harness`, puis lis le template `assets/templates/SPEC-XXX.md`.
2. Si `<projet>.local.db` existe, lis directement `project_specs` et les commentaires humains ouverts (`qa_comments`).
3. **Jalon bloquant (`⛔ STOP`)** : avant toute modification d'une spec existante ou validée, pose tes questions et présente le diff proposé ; **ne rien écrire** sans validation humaine explicite.

## Étape 2 — Rédaction

Rédige `docs/specs/SPEC-XXX-<nom>.md` avec :
- Intent (Problème / Objectif)
- User Story
- Exigences (table ID / Exigence / Critère de fin DoD)
- Edge cases
- PWA / Offline (requis ou non)
- Modèle de données & API (collection + routes)
- Fichiers impactés
- Tâches d'exécution (T1 backend, T2 UI, T3 build/lint, T4 commit)

## Étape 3 — Statut, DB locale (`/admin/specs`) & Test Cases

- Statut initial : `DRAFT` → soumettre à l'utilisateur pour validation (`APPROVED` — statuts unifiés : `DRAFT → APPROVED → IN_PROGRESS → TESTING → DONE`).
- **Écriture atomique DB + Markdown** : synchroniser la spec dans `<projet>.local.db` (`project_specs`) et `docs/specs/SPEC-XXX-<nom>.md` via `sync-specs.ts` pour qu'elle apparaisse sur `/admin/specs`.
- Une fois validée, proposer d'enchaîner avec `/test-plan SPEC-XXX` pour produire `docs/tests/SCENARIOS-XXX-<nom>.md` + `/admin/test` avant la Phase 6.

## Étape 4 — Livrable

Présente le chemin du fichier, le lien `https://<projet>.test/admin/specs`, le statut, les tâches ordonnées et la commande `/test-plan SPEC-XXX` prête à lancer.
