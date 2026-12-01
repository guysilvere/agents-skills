---
name: test-plan
description: Génère ou met à jour un cahier de Test Cases Agile (docs/tests/SCENARIOS-XXX-nom.md) et synchronise /admin/test dans la DB locale.
---

# Plan de Test Cases Agile (SCENARIOS-XXX)

Crée ou mets à jour le cahier de Test Cases digitalisés pour la fonctionnalité ou la spec demandée.

## Étape 1 — Prérequis, Template & Lecture DB locale

1. Charge la skill `pwa-test-harness` et lis le template `assets/templates/SCENARIOS-XXX.md`.
2. Lis la spécification cible dans `docs/specs/SPEC-XXX-*.md` et les comptes de test locaux dans `docs/credentials.md` (jamais commité).
3. **Lecture directe DB locale** : si `<projet>.local.db` existe, lis les Test Cases existants, les derniers résultats par étape (`qa_results.steps_results_json`) et les commentaires humains (`qa_comments`).
4. **Jalon bloquant (`⛔ STOP`)** : avant toute modification d'un Test Case existant ou validé, pose tes questions et présente le diff proposé ; **ne rien écrire** sans validation humaine explicite.

## Étape 2 — Rédaction des 5 familles Agile PWA

Rédige `docs/tests/SCENARIOS-XXX-<nom>.md` en couvrant systématiquement :
- **Nominal (*Happy Path*)** : parcours métier complet de bout en bout.
- **Alternatif** : variantes valides, retours arrière, annulations volontaires.
- **Limites & Erreurs (*Negative / Boundary*)** : champs invalides (Zod), doublons, double-soumission, états vides, timeouts.
- **Sécurité & RBAC (Anti-IDOR)** : visiteur anonyme, tentative d'accès aux données d'un autre utilisateur/tenant (Turso sans RLS).
- **PWA, Mobile & Hors-ligne** : perte réseau (`Offline`), reprise réseau, rendu mobile `390×844`, cibles tactiles `≥ 44px`.

Pour chaque Test Case (`TC-<DOMAINE>-NN`), utilise impérativement le format tabulaire :
- **Purpose** : objectif vérifié par le test.
- **Méta** : `Catégorie` · `Priorité` (`P0_BLOCKING` | `P1_CORE` | `P2_NICE_TO_HAVE`) · `Niveau` (`unit` | `integration` | `harness` | `e2e`) · `Exigence`.
- **Acteur** & **Préconditions**.
- **Tableau numéroté 4 colonnes** : `| # | Étape à suivre | Résultat espéré | Statut |` (`—` par défaut, puis `PASS`, `FAIL`, `NOT APPLICABLE`).
- **Verdict global** & **Notes** (motif obligatoire pour `NOT APPLICABLE`, lien Issue GitHub si `FAIL` bloquant).

## Étape 3 — Intégrations & Double Synchronisation (`/admin/test`)

- Si la spec implique paiements, webhooks ou emails : déléguer à `integrations` pour compléter les cas sandbox (HMAC, idempotence, dunning, échec/annulation).
- **Double mise à jour obligatoire** : synchroniser les Test Cases dans `<projet>.local.db` (`qa_scenarios`) via `sync-specs.ts` pour qu'ils soient immédiatement visibles et exécutables sur `/admin/test`.

## Étape 4 — Livrable

Présente le chemin de `docs/tests/SCENARIOS-XXX-<nom>.md`, le lien `https://<projet>.test/admin/test`, la matrice `REQ → TC` et le décompte par priorité (`P0`/`P1`/`P2`).
