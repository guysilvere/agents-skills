---
description: Génère ou met à jour une spécification fonctionnelle (docs/specs/SPEC-XXX-nom.md) et la synchronise dans /admin/specs (DB locale).
agent: lead-dev
---

Génère ou mets à jour la spécification fonctionnelle unitaire pour $ARGUMENTS (nom de la fonctionnalité) :

1. Charge les skills `pwa-developpement` et `pwa-test-harness`, puis lis le template `assets/templates/SPEC-XXX.md`.
2. Si `<projet>.local.db` existe, **lis directement** `project_specs` et `qa_comments` (`entity_type = 'spec'`) pour prendre en compte l'état actuel et les commentaires humains.
3. **Jalon bloquant (`⛔ STOP`)** : si la spec existe déjà ou a été validée par l'humain, pose tes questions et présente les modifications envisagées ; **attends une validation humaine explicite** avant toute écriture.
4. Produis `docs/specs/SPEC-XXX-<nom>.md` avec le template standard obligatoire :
   - Intent (Problème/Objectif), User Story, Exigences (table ID/Exigence/DoD), Edge cases, PWA/Offline, Modèle de données & API, Fichiers impactés, Tâches d'exécution.
5. Statut initial : `DRAFT` → soumets à validation utilisateur pour passer à `APPROVED` (statuts unifiés : `DRAFT → APPROVED → IN_PROGRESS → TESTING → DONE`).
6. **Écriture atomique DB + Markdown** : synchronise la spec dans `<projet>.local.db` (`project_specs`) et dans `docs/specs/SPEC-XXX-<nom>.md` afin qu'elle soit immédiatement visible et suivie sur `/admin/specs`.
7. Une fois la spec validée, propose d'enchaîner avec `/test-plan SPEC-XXX` pour générer les Test Cases (`docs/tests/SCENARIOS-XXX-<nom>.md` + `/admin/test`) avant le développement.
8. Respecte la living documentation : si la spec impacte DB/API/UI, signale les fichiers docs à mettre à jour.
