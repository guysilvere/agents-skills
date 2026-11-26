# [SCENARIOS-XXX] [Nom de la fonctionnalité]

> **Spec liée** : `docs/specs/SPEC-XXX-<nom>.md`
> **Statut** : DRAFT / READY / VALIDATED
> **Phase Roadmap** : Phase 5 (conception) → Phase 6 (implémentation) → Phase 7 (validation)
> **Comptes de test** : `docs/credentials.md` (local uniquement, jamais commité)

---

## 1. Matrice de traçabilité (Exigences → Scénarios)

| Exigence / Edge | Scénarios | Catégorie | Priorité | Niveau cible |
| --- | --- | --- | --- | --- |
| REQ-01 | TC-XXX-01, TC-XXX-02 | nominal, alternatif | P0_BLOCKING | e2e, harness |
| EDGE-01 | TC-XXX-03 | limite | P1_CORE | unit, integration |
| RBAC / Anti-IDOR | TC-XXX-04 | securite | P0_BLOCKING | integration, harness |
| PWA / Offline | TC-XXX-05 | pwa-offline | P1_CORE | e2e |

---

## 2. Scénarios Nominaux (Happy Path)

### TC-XXX-01 — [Parcours nominal principal]
- **Catégorie** : `nominal`
- **Priorité** : `P0_BLOCKING`
- **Niveau** : `e2e`
- **Exigence** : `REQ-01`
- **Acteur** : `user@<projet>.test` (rôle : utilisateur standard)
- **Préconditions** : utilisateur connecté, données de seed présentes en base locale (`<projet>.local.db`)
- **Étapes** :
  - **Étant donné** que l'utilisateur est sur `<route>`
  - **Quand** il [action utilisateur précise]
  - **Et** qu'il valide [bouton / formulaire]
  - **Alors** [changement UI observable]
  - **Et** [état attendu en base / réponse HTTP]
- **Résultat attendu** : HTTP `200`/`201`, donnée persistée, feedback UI clair sans erreur console.

---

## 3. Scénarios Alternatifs

### TC-XXX-02 — [Variante valide ou annulation volontaire]
- **Catégorie** : `alternatif`
- **Priorité** : `P1_CORE`
- **Niveau** : `harness`
- **Exigence** : `REQ-01`
- **Acteur** : `user@<projet>.test`
- **Préconditions** : [état initial]
- **Étapes** :
  - **Étant donné** [contexte]
  - **Quand** [action alternative ou annulation]
  - **Alors** [comportement attendu propre, aucune donnée corrompue]
- **Résultat attendu** : retour à l'état stable, aucune écriture partielle en base.

---

## 4. Scénarios Limites & Erreurs (Negative / Boundary)

### TC-XXX-03 — [Entrée invalide / doublon / double-soumission]
- **Catégorie** : `limite`
- **Priorité** : `P1_CORE`
- **Niveau** : `integration`
- **Exigence** : `EDGE-01`
- **Acteur** : `user@<projet>.test`
- **Préconditions** : [donnée existante ou champ hors bornes]
- **Étapes** :
  - **Étant donné** [contexte limite]
  - **Quand** il soumet [donnée invalide / requête dupliquée]
  - **Alors** la validation Zod rejette la requête (`400`/`409`)
  - **Et** un message d'erreur inline clair s'affiche sans perte de saisie
- **Résultat attendu** : aucune mutation en base, erreur explicite accessible (ARIA).

---

## 5. Scénarios Sécurité & RBAC (Anti-IDOR)

### TC-XXX-04 — [Tentative d'accès à une ressource d'un autre utilisateur]
- **Catégorie** : `securite`
- **Priorité** : `P0_BLOCKING`
- **Niveau** : `integration`
- **Exigence** : `RBAC`
- **Acteur** : `user@<projet>.test` (tentant d'accéder aux données d'un autre compte) ou visiteur anonyme
- **Préconditions** : ressource appartenant à un autre utilisateur/tenant existante en base
- **Étapes** :
  - **Étant donné** que l'acteur est connecté avec un autre compte (ou non authentifié)
  - **Quand** il appelle directement `GET/POST/PATCH/DELETE /api/.../<id_autre>`
  - **Alors** le serveur répond `401` (non connecté) ou `403`/`404` (non propriétaire)
  - **Et** aucune donnée sensible n'est exposée dans la réponse ou les logs
- **Résultat attendu** : contrôle applicatif effectif côté serveur (Turso sans RLS).

---

## 6. Scénarios PWA, Mobile & Hors-ligne

### TC-XXX-05 — [Comportement hors-ligne et rendu mobile 390×844]
- **Catégorie** : `pwa-offline`
- **Priorité** : `P1_CORE`
- **Niveau** : `e2e`
- **Exigence** : `PWA/Offline`
- **Acteur** : `user@<projet>.test` (émulation mobile `iPhone 15` / `390×844`)
- **Préconditions** : application chargée en HTTPS (`https://<projet>.test`), Service Worker actif
- **Étapes** :
  - **Étant donné** que le réseau passe en mode `Offline`
  - **Quand** l'utilisateur navigue ou déclenche [action]
  - **Alors** l'interface affiche l'état hors-ligne ou la file de synchronisation sans écran blanc
  - **Et** aucun scroll horizontal ni cible tactile `< 44px` n'apparaît
- **Résultat attendu** : dégradation gracieuse offline + reprise propre au retour réseau.

---

## 7. Critères de sortie QA (DoD)
- [ ] `100 %` des scénarios `P0_BLOCKING` exécutés et au vert (`passed`).
- [ ] `≥ 95 %` des scénarios `P1_CORE` exécutés et au vert (écarts documentés en Issue GitHub).
- [ ] Scénarios synchronisés dans `/admin/test` (`qa_scenarios`) si le cockpit est activé.
- [ ] Aucun secret ni compte de production dans ce fichier.
