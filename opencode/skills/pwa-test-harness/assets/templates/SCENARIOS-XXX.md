# [SCENARIOS-XXX] [Nom de la fonctionnalité]

> **Spec liée** : `docs/specs/SPEC-XXX-<nom>.md`
> **Statut** : DRAFT / APPROVED / VALIDATED
> **Phase Roadmap** : Phase 5 (conception) → Phase 6 (implémentation) → Phase 7 (validation)
> **Comptes de test** : `docs/credentials.md` (local uniquement, jamais commité)
> **Synchronisation DB locale** : `<projet>.local.db` → visible et exécutable sur `/admin/test`

---

## 1. Matrice de traçabilité (Exigences → Test Cases)

| Exigence / Edge | Test Cases | Catégorie | Priorité | Niveau cible |
| --- | --- | --- | --- | --- |
| REQ-01 | TC-XXX-01, TC-XXX-02 | nominal, alternatif | P0_BLOCKING | e2e, harness |
| EDGE-01 | TC-XXX-03 | limite | P1_CORE | unit, integration |
| RBAC / Anti-IDOR | TC-XXX-04 | securite | P0_BLOCKING | integration, harness |
| PWA / Offline | TC-XXX-05 | pwa-offline | P1_CORE | e2e |

> **Règles de statut par étape** : `—` (non exécuté) · `PASS` (conforme) · `FAIL` (écart constaté + note + Issue GitHub si `P0_BLOCKING`) · `NOT APPLICABLE` (hors contexte d'exécution + motif obligatoire en note).
> **Verdict global du TC** : `FAIL` dès qu'au moins 1 étape est `FAIL` · `PASS` si toutes les étapes applicables sont `PASS` · `NOT APPLICABLE` si toutes les étapes sont `NOT APPLICABLE`.

---

## 2. Scénarios Nominaux (Happy Path)

### TC-XXX-01 — [Parcours nominal principal]
- **Purpose** : Vérifier qu'un utilisateur authentifié peut exécuter le parcours nominal complet et que la donnée est persistée proprement sans erreur.
- **Méta** : `nominal` · `P0_BLOCKING` · `e2e` · `REQ-01`
- **Acteur** : `user@<projet>.test` (utilisateur standard)
- **Préconditions** : utilisateur connecté, données de seed présentes dans `<projet>.local.db`.

| # | Étape à suivre | Résultat espéré | Statut |
| :-: | --- | --- | :-: |
| 1 | Ouvrir `<route>` depuis la navigation principale. | La page se charge (`200`) sans erreur console et affiche les contrôles attendus. | — |
| 2 | Renseigner les champs requis et cliquer sur **[Bouton de validation]**. | Requête `POST /api/...` retourne `200`/`201`, un feedback UI de succès s'affiche. | — |
| 3 | Recharger la page et vérifier l'état en base locale (`<projet>.local.db`). | La donnée persistée réapparaît intacte à l'écran et correspond exactement à l'enregistrement en base. | — |

- **Verdict global** : `PENDING`
- **Notes** : —

---

## 3. Scénarios Alternatifs

### TC-XXX-02 — [Variante valide ou annulation volontaire]
- **Purpose** : Vérifier qu'une annulation en cours de saisie ou une variante valide du parcours n'altère pas l'état existant.
- **Méta** : `alternatif` · `P1_CORE` · `harness` · `REQ-01`
- **Acteur** : `user@<projet>.test` (utilisateur standard)
- **Préconditions** : utilisateur connecté sur `<route>` avec un enregistrement existant.

| # | Étape à suivre | Résultat espéré | Statut |
| :-: | --- | --- | :-: |
| 1 | Modifier un champ du formulaire sans enregistrer puis cliquer sur **Annuler**. | Retour immédiat à l'état précédent sans erreur UI ni appel API d'écriture. | — |
| 2 | Vérifier l'enregistrement en base locale (`<projet>.local.db`). | Aucune écriture partielle ni modification non voulue n'a été enregistrée. | — |

- **Verdict global** : `PENDING`
- **Notes** : —

---

## 4. Scénarios Limites & Erreurs (Negative / Boundary)

### TC-XXX-03 — [Entrée invalide / doublon / double-soumission]
- **Purpose** : Vérifier que la validation Zod rejette les entrées invalides ou dupliquées tout en préservant la saisie utilisateur.
- **Méta** : `limite` · `P1_CORE` · `integration` · `EDGE-01`
- **Acteur** : `user@<projet>.test` (utilisateur standard)
- **Préconditions** : donnée existante en base ou champ hors bornes préparé.

| # | Étape à suivre | Résultat espéré | Statut |
| :-: | --- | --- | :-: |
| 1 | Soumettre le formulaire avec une donnée invalide (ou hors bornes). | Le serveur rejette la requête (`400`) via Zod ; un message d'erreur inline accessible (ARIA) s'affiche sans effacer les autres champs. | — |
| 2 | Soumettre deux fois rapidement la même requête valide (double-clic / doublon). | Aucune création en double (`409` ou bouton désactivé pendant l'envoi) ; intégrité préservée en base. | — |

- **Verdict global** : `PENDING`
- **Notes** : —

---

## 5. Scénarios Sécurité & RBAC (Anti-IDOR)

### TC-XXX-04 — [Tentative d'accès à une ressource d'un autre utilisateur]
- **Purpose** : Vérifier que le contrôle d'accès applicatif côté serveur SvelteKit empêche tout accès non autorisé ou inter-tenant (Turso sans RLS).
- **Méta** : `securite` · `P0_BLOCKING` · `integration` · `RBAC`
- **Acteur** : visiteur anonyme, puis `user@<projet>.test` ciblant une ressource d'un autre compte
- **Préconditions** : ressource appartenant à un autre utilisateur/tenant existante en base locale.

| # | Étape à suivre | Résultat espéré | Statut |
| :-: | --- | --- | :-: |
| 1 | Appeler `GET /api/.../<id_autre>` sans session authentifiée. | Le serveur répond `401` et ne renvoie aucune donnée sensible. | — |
| 2 | Authentifié avec `user@<projet>.test`, appeler `GET/PATCH/DELETE /api/.../<id_autre>`. | Le serveur répond `403` ou `404` ; aucune donnée de l'autre utilisateur n'est exposée ni modifiée. | — |

- **Verdict global** : `PENDING`
- **Notes** : —

---

## 6. Scénarios PWA, Mobile & Hors-ligne

### TC-XXX-05 — [Comportement hors-ligne et rendu mobile 390×844]
- **Purpose** : Vérifier la résilience hors-ligne du Service Worker et l'ergonomie tactile sur viewport mobile standard.
- **Méta** : `pwa-offline` · `P1_CORE` · `e2e` · `PWA`
- **Acteur** : `user@<projet>.test` (émulation mobile `iPhone 15` / `390×844`)
- **Préconditions** : application chargée en HTTPS (`https://<projet>.test`), Service Worker actif.

| # | Étape à suivre | Résultat espéré | Statut |
| :-: | --- | --- | :-: |
| 1 | Passer le navigateur en mode `Offline` et recharger `<route>`. | L'interface affiche l'état hors-ligne (ou le cache) sans écran blanc ni crash JS. | — |
| 2 | Inspecter le rendu à `390×844` et mesurer les cibles tactiles principales. | Aucun débordement horizontal (`scrollWidth <= innerWidth`) et toutes les cibles tactiles mesurent `≥ 44×44px`. | — |
| 3 | Rétablir le réseau (`Online`) et relancer l'action métier. | Reprise propre sans perte d'état ni doublon. | — |

- **Verdict global** : `PENDING`
- **Notes** : —

---

## 7. Critères de sortie QA (DoD)
- [ ] `100 %` des scénarios `P0_BLOCKING` exécutés et au vert (`PASS`).
- [ ] `≥ 95 %` des scénarios `P1_CORE` exécutés et au vert (écarts documentés en Issue GitHub).
- [ ] Tous les `NOT APPLICABLE` sont justifiés en note.
- [ ] Scénarios synchronisés dans `<projet>.local.db` et visibles sur `/admin/test`.
- [ ] Aucun secret ni compte de production dans ce fichier.
