---
description: Génère un cahier de scénarios de tests Agile (docs/tests/SCENARIOS-XXX-nom.md) depuis une SPEC-XXX et prépare la synchro /admin/test.
agent: lead-dev
---

Génère le cahier de scénarios de tests Agile PWA pour $ARGUMENTS (ex: `SPEC-004` ou nom de fonctionnalité) :

1. Charge la skill `pwa-test-harness` (`skill pwa-test-harness`) et lis le template `assets/templates/SCENARIOS-XXX.md`.
2. Lis la spec cible dans `docs/specs/SPEC-XXX-*.md` et les comptes de test locaux dans `docs/credentials.md` (ne jamais commiter `docs/credentials.md`).
3. Produis `docs/tests/SCENARIOS-XXX-<nom>.md` en couvrant obligatoirement les **5 familles Agile PWA** :
   - **Nominal** (*Happy Path*) : parcours complet de bout en bout.
   - **Alternatif** : variantes valides et annulations propres.
   - **Limites & Erreurs** (*Negative / Boundary*) : validation Zod, doublons, double-clic, états vides.
   - **Sécurité & RBAC (Anti-IDOR)** : anonyme, accès inter-utilisateurs/tenants (Turso sans RLS).
   - **PWA, Mobile & Hors-ligne** : mode `Offline`, reprise réseau, mobile `390×844`, cibles `≥ 44px`.
4. Pour chaque scénario (`TC-<DOMAINE>-NN`), renseigne : `Catégorie`, `Priorité` (`P0_BLOCKING`/`P1_CORE`/`P2_NICE_TO_HAVE`), `Niveau` (`unit`/`integration`/`harness`/`e2e`), `Exigence` (`REQ`/`EDGE`), `Acteur`, `Préconditions`, étapes Gherkin (`Étant donné / Quand / Alors`) et `Résultat attendu`.
5. Si la spec touche aux paiements, webhooks ou emails : signale qu'`integrations` doit compléter les cas sandbox (HMAC, idempotence, dunning, échec) et applique le jalon humain si requis.
6. Si le cockpit `/admin/test` existe sur le projet, propose d'ingérer les scénarios via `sync-specs.ts` (`scanScenariosDirectory`).
7. Livre le chemin du fichier, la matrice `REQ → TC`, et le décompte par priorité (`P0`/`P1`/`P2`).
