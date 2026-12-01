# DATABASE — <Nom du projet>

> Schéma + **règles d'autorisation**. Mis à jour à chaque modification de schéma. Ultra-léger.

## Moteur
- **Turso (libSQL)** — base managée (cloud staging / production).
- **Dev local** : base locale SQLite directe via fichier unique `file:<projet>.local.db` (aucun démon `turso dev` ni conteneur requis, isolation stricte par projet, données persistantes sur disque). Réinitialisation instantanée : `rm -f <projet>.local.db && npm run db:migrate`.
- **Git & exclusion** : `<projet>.local.db` et tous les artefacts de base (`*.local.db`, `*.db`, `*.db-journal`, `*.db-wal`, `*.sqlite*`) sont **strictement exclus dans `.gitignore`**.
- ⚠️ **Turso n'a pas de row-level security.** Contrairement à PocketBase (API rules) ou PostgreSQL (RLS), **aucune règle d'accès n'est déclarée dans la base** : toute l'autorisation est **applicative**.

## Autorisation — règle structurante
- **Un seul runtime possède la base et l'autorisation** : les server routes SvelteKit (`src/lib/server/`).
- Aucun accès Turso ailleurs — pas de client dans le navigateur, pas de second service qui écrirait directement.
- Un module unique `src/lib/server/auth/authorize.ts` : **chaque** lecture/écriture passe par lui.
- **Requêtes scopées par utilisateur** : jamais de `SELECT * FROM orders` sans clause de propriété. C'est là que naissent les IDOR.
- Jeton Turso **scopé** par environnement quand c'est possible (`turso db tokens create <db> --read-only`, `-p <table>:<actions>`).

## Tables

### `users`
| Champ | Type | Contraintes |
|-------|------|-------------|
| id | text | PK |
| email | text | unique, indexé |
| name | text | |
| role | text | admin / éditeur / lecteur |

### `[nom_table]`
| Champ | Type | Contraintes |
|-------|------|-------------|
| id | text | PK |
| user_id | text | FK → users.id, **indexé** |

## Matrice d'autorisation (obligatoire)
> Toute table doit figurer ici. « Aucun accès » est une réponse valide ; une case vide ne l'est pas.

| Table | Lire | Créer | Modifier | Supprimer | Implémenté dans |
|-------|------|-------|----------|-----------|-----------------|
| users | soi-même | inscription | soi-même | admin | `authorize.ts` |
| [table] | | | | | |

## Relations
- `users` 1—N `[nom_table]` (via `user_id`)

## Multi-tenant — décision obligatoire

| Modèle | Description | Retenu |
| --- | --- | --- |
| **`tenant_id` partagé** | une base, colonne de cloisonnement, filtre obligatoire sur chaque requête | [ ] |
| **Base dédiée par tenant** | une base Turso par organisation — isolation physique | [ ] |
| **Mono-tenant** | pas de cloisonnement, un déploiement par client | [ ] |

- **Décision** : [modèle retenu] — [justification]
- **Où le filtre est appliqué** : [ex. `src/lib/server/auth/authorize.ts` — obligatoire sur **chaque** requête, jamais dans les composants]
- **Test de non-régression** : [comment on vérifie qu'un utilisateur A ne lit pas les données de B]

⚠️ **Turso n'a pas de RLS.** Le cloisonnement repose **entièrement** sur ce filtre applicatif.
Une requête qui l'oublie = fuite inter-clients silencieuse. C'est le risque n°1 de cette stack.

## Paiements (si applicable)
- Idempotence webhook : **contrainte d'unicité sur `payment_reference`**.
- Machine à états des statuts — transitions interdites refusées.
- Montants stockés en **entiers XOF**.

## Cockpit Specs & Banc QA (systématique — Phase 4 → ouverture Phase 5)
- Tables : `project_specs`, `qa_suites`, `qa_scenarios`, `qa_runs`, `qa_results`, `qa_comments`, `qa_activity_log`.
- Schéma de référence : `pwa-test-harness/assets/schemas/harness.sql` (initialisé dans `file:<projet>.local.db`).
- Autorisation : accès libre en local (`.test`/`.local`), protégé `super_admin` (`404` sinon) en production.
- Lecture directe IA : les agents lisent directement `<projet>.local.db` (specs, résultats par étape, commentaires) avec jalon `⛔ STOP` avant toute modification d'une spec ou d'un Test Case existant/validé.

## Stratégie de migration
- Migrations SQL versionnées dans `migrations/` — numérotées, **jamais modifiées après application**.
- Isolation stricte : deux bases Turso (staging / production) et deux jetons distincts.
- Ordre : backup → migration testée sur copie de staging → déploiement → vérification. Rollback documenté dans `RUNBOOK.md`.
- Seeders : `scripts/seed` — **refuse de s'exécuter hors local/staging**.

## Dictionnaire de données (champs calculés / globaux)
- [champ] : [définition / formule]

## Synchronisation
- Toute modification de table, de contrainte **ou de règle d'autorisation** → mise à jour immédiate de ce fichier (Living Documentation).
