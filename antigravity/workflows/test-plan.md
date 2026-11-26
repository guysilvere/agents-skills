---
name: test-plan
description: Génère un cahier de scénarios de tests Agile (docs/tests/SCENARIOS-XXX-nom.md) depuis une SPEC-XXX et prépare la synchro /admin/test.
---

# Plan de scénarios de tests Agile (SCENARIOS-XXX)

Crée le cahier de scénarios de tests élaborés pour la fonctionnalité ou la spec demandée.

## Étape 1 — Prérequis & Template

1. Charge la skill `pwa-test-harness` et lis le template `assets/templates/SCENARIOS-XXX.md`.
2. Lis la spécification cible dans `docs/specs/SPEC-XXX-*.md`.
3. Consulte `docs/credentials.md` pour utiliser les rôles et comptes de test locaux exacts (sans jamais exposer de secret de production).

## Étape 2 — Rédaction des 5 familles Agile PWA

Rédige `docs/tests/SCENARIOS-XXX-<nom>.md` en couvrant systématiquement :
- **Nominal (*Happy Path*)** : parcours métier complet de bout en bout.
- **Alternatif** : variantes valides, retours arrière, annulations volontaires.
- **Limites & Erreurs (*Negative / Boundary*)** : champs invalides (Zod), doublons, double-soumission, états vides, timeouts.
- **Sécurité & RBAC (Anti-IDOR)** : visiteur anonyme, tentative d'accès aux données d'un autre utilisateur/tenant (Turso sans RLS).
- **PWA, Mobile & Hors-ligne** : perte réseau (`Offline`), reprise réseau, rendu mobile `390×844`, cibles tactiles `≥ 44px`.

Pour chaque scénario (`TC-<DOMAINE>-NN`), renseigne :
- `Catégorie` (`nominal` | `alternatif` | `limite` | `securite` | `pwa-offline`)
- `Priorité` (`P0_BLOCKING` | `P1_CORE` | `P2_NICE_TO_HAVE`)
- `Niveau` (`unit` | `integration` | `harness` | `e2e`)
- `Exigence` (`REQ-XX` / `EDGE-XX` / `RBAC` / `PWA`)
- `Acteur`, `Préconditions`, étapes Gherkin (`Étant donné / Quand / Alors`) et `Résultat attendu`.

## Étape 3 — Intégrations & Synchronisation Cockpit QA

- Si la spec implique paiements, webhooks ou emails : déléguer à `integrations` pour compléter les cas sandbox (signature HMAC, idempotence, dunning, échec/annulation).
- Si le cockpit `/admin/test` existe sur le projet : synchroniser les scénarios vers `qa_scenarios` via `sync-specs.ts`.

## Étape 4 — Livrable

Présente le chemin de `docs/tests/SCENARIOS-XXX-<nom>.md`, la matrice de traçabilité `REQ → TC`, et le décompte par priorité (`P0`/`P1`/`P2`).
