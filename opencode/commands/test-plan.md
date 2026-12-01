---
description: Génère ou met à jour un cahier de Test Cases Agile (docs/tests/SCENARIOS-XXX-nom.md) et synchronise /admin/test dans la DB locale.
agent: lead-dev
---

Génère ou mets à jour les Test Cases Agile PWA pour $ARGUMENTS (ex: `SPEC-004` ou nom de fonctionnalité) :

1. Charge la skill `pwa-test-harness` (`skill pwa-test-harness`) et lis le template `assets/templates/SCENARIOS-XXX.md`.
2. Lis la spec cible dans `docs/specs/SPEC-XXX-*.md`, les comptes de test locaux dans `docs/credentials.md` (jamais commité), et **lis directement `<projet>.local.db`** (`qa_scenarios`, `qa_results`, `qa_comments`) s'il existe déjà des tests, résultats ou commentaires humains.
3. **Jalon bloquant (`⛔ STOP`)** : si le cahier ou des Test Cases existent déjà, présente les questions / propositions de modification et **attends une validation humaine explicite** avant toute écriture.
4. Produis `docs/tests/SCENARIOS-XXX-<nom>.md` en couvrant obligatoirement les **5 familles Agile PWA** (`nominal`, `alternatif`, `limite`, `securite` RBAC/Anti-IDOR, `pwa-offline` mobile `390×844` / `≥ 44px`).
5. Pour chaque Test Case (`TC-<DOMAINE>-NN`), utilise le format standard obligatoire :
   - **Purpose** (objectif métier/sécurité vérifié)
   - **Méta** (`Catégorie` · `Priorité` `P0_BLOCKING`/`P1_CORE`/`P2_NICE_TO_HAVE` · `Niveau` `unit`/`integration`/`harness`/`e2e` · `Exigence`)
   - **Acteur** & **Préconditions**
   - **Tableau numéroté 4 colonnes** : `| # | Étape à suivre | Résultat espéré | Statut |` (`—`, `PASS`, `FAIL`, `NOT APPLICABLE`) + **Verdict global** + **Notes**.
6. Si la spec touche aux paiements, webhooks ou emails : signale qu'`integrations` doit compléter les cas sandbox (HMAC, idempotence, dunning, échec) et applique le jalon humain si requis.
7. **Double mise à jour obligatoire** : synchronise systématiquement les Test Cases dans `<projet>.local.db` (`qa_scenarios`) pour qu'ils soient immédiatement visibles et exécutables sur `/admin/test`.
8. Livre le chemin du fichier, le lien `/admin/test`, la matrice `REQ → TC`, et le décompte par priorité (`P0`/`P1`/`P2`).
