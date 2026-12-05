# CHANGELOG

## [En cours]

### Ajouté
- **Serveur MCP Stitch (Google)** : génération de maquettes UI par IA — remote `https://stitch.googleapis.com/mcp`, auth par header `X-Goog-Api-Key`, jeton global `.tokens/stitch` (existant, chmod 600), `oauth: false`.

## [2.14.0] — 2026-12-03

### Ajouté
- **Serveur MCP Dynadot** (`01da44a`) : gestion des domaines via OAuth.
- **Page interactive des interactions agents/skills/phases** (`3b3a5cb`) dans `WORKFLOW.md`.

### Modifié
- **Retrait de Claude Code de l'écosystème** (`c1eb6b2`) : recentrage sur OpenCode + Antigravity.

### Corrigé
- **Chargement des agents OpenCode** (`3f8eddf`) : frontmatter `tools` invalide réparé.
- **Modèles retirés du catalogue des fournisseurs** (`89abac5`) : `deepseek/deepseek-v4` et `deepseek/deepseek-v4-flash` disparus — `ops-quality` et `integrations` passent sur `opencode-go/deepseek-v4.1-flash`, `lead-dev` sur `opencode-go/glm-5.3`. Antigravity non affecté (alias `flash`).

## [2.13.0] — 2026-12-01

> Entrée ajoutée rétroactivement (rattrapage : omise lors de la release, PR #37).

- **Auditeur périodique du workflow** (`ef89507`) : hook Stop + CI, templates Markdown alignés.

## [2.12.0] — 2026-12-01

> Entrée ajoutée rétroactivement (rattrapage : omise lors de la release, PR #36).

- **Digitalisation du cockpit QA** (`4424f78`) : `/admin/specs` et `/admin/test` au format tabulaire (Purpose + étapes PASS/FAIL), workflow aligné.
- **Scénarios de tests Agile PWA** (`8b2ceb0`) : commande `/test-plan`.

## [2.11.0] — 2026-11-18

> Entrée ajoutée rétroactivement (rattrapage : omise lors de la release).

- **Alignement multi-outils, garde-fous déterministes et industrialisation agents-as-code** (`98f1475`, SPEC-001 à SPEC-010).

## [2.10.0] — 2026-11-17

### Ajouté
- **Traçabilité des bugs & incidents dans GitHub Issues** :
  - Nouveau workflow `/fix` ([antigravity/workflows/fix.md](antigravity/workflows/fix.md), [opencode/commands/fix.md](opencode/commands/fix.md)) avec verrou d'Issue GitHub obligatoire avant modification du code.
  - Seuil explicite dans `WORKFLOW.md` et `shared-git-conventions` (micro-erreurs locales exclues ; obligatoire pour bugs QA, `⛔`/`⚠️` récurrents de `/validate`, erreurs > 1 tentative, incidents).
  - Champ `Issue` ajouté au format de relais inter-agents et au rapport fixe `ops-quality`.
  - Câblage de `/validate` (ouverture/commentaire d'Issue sur blocage) et `/release` (liaison `Closes #<id>` en PR).
  - Règle GitHub Issues et permission `gh issue *` ajoutées à l'agent `integrations`.
- **Skill `scroll-craft`** :
  - Intégration et adaptation pour les landing pages premium pilotées par le scroll (moteur, références, scripts de vérification `shoot.mjs` / `doctor.mjs`).

## [2.9.0] — 2026-11-16

### Ajouté
- **Gestion des comptes tests locaux (`docs/credentials.md`)** :
  - Obligation d'utiliser les mêmes comptes de test locaux tout au long du cycle de vie du projet.
  - Création dès le scaffold de `docs/credentials.md` (identifiants login/email et mot de passe en clair pour tous les rôles).
  - Fichier local uniquement, strictement exclu du versioning Git (`.gitignore`) et jamais commité.
- **Lancement conteneurisé obligatoire (Docker & OrbStack)** :
  - Obligation de lancer les applications en dev local via `docker compose -f docker-compose.dev.yml up` (aucun serveur nu sur l'hôte).
- **Auto-démarrage de Caddy & Domaines locaux (.test / .local)** :
  - Détection automatique et lancement de Caddy en arrière-plan s'il est inactif.
  - Configuration automatique du bloc `<projet>.test` et `<projet>.local` avec `tls internal` et `reverse_proxy`.
- **Répertoire central des ports & Verrouillage anti-doublon (`~/Projets/PROJECTS_REGISTRY.md`)** :
  - Registre partagé unique à la racine de `~/Projets/` répertoriant tous les projets, domaines, conteneurs et ports réservés sans chevauchement.
  - Template officiel `assets/templates/PROJECTS_REGISTRY.md`.
- **Vérification et assainissement préalable de `/etc/hosts`** :
  - Inspection obligatoire avant tout démarrage local pour s'assurer que les domaines locaux pointent vers `127.0.0.1` et `::1`.
  - Inscription immédiate et élimination des erreurs de syntaxe, lignes orphelines et conflits d'adresses.

## [2.8.0] — 2026-11-09

### Ajouté
- **Pixel Office v0.5.0 — Lancement Automatique Chrome & Découverte Dynamique** :
  - **Auto-lancement Google Chrome sans doublon** : Démarrage automatique de `https://pixel-office.test/` dès qu'un agent ou une skill est sollicité dans Antigravity, OpenCode ou Claude Code via inspection AppleScript des onglets Chrome existants.
  - **Découverte dynamique d'agents en temps réel** : Scan automatique des répertoires d'agents (`antigravity/agents/*.md`, `opencode/agents/*.md`, `claude/agents/*.md`), instanciation immédiate d'un sprite, attribution d'un poste de travail et insertion dans la Régie sans rechargement.
  - **Catalogue dynamique des skills** : Détection temps réel de toutes les skills déclarées (`~/.gemini/config/skills/`, `opencode/skills/`) et affichage réactif de leurs libellés et métadonnées.

## [2.7.0] — 2026-10-30

### Modifié
- **Standardisation de la base de données locale (`file:<projet>.local.db`)** :
  - Abandon des instances de serveurs locaux (`turso dev`, conteneurs Docker `sqld`) au profit du mode fichier SQLite/libSQL direct `file:<projet>.local.db` isolé par projet.
  - Zéro consommation de ressources (0% CPU / 0 Mo RAM) au repos, persistance automatique sur disque et réinitialisation instantanée (`rm -f <projet>.local.db && npm run db:migrate`).
  - **Exclusion Git stricte** : Obligation d'inscrire les bases locales et leurs journaux (`*.local.db`, `*.db`, `*.db-journal`, `*.db-wal`, `*.sqlite*`) dans `.gitignore`. Intégration de cette vérification dans les checklists pré-commit et sécurité (`pwa-validation`, `ops-quality`).
  - Alignement de tous les agents (`lead-dev`, `ops-quality`, `integrations` sous OpenCode, Antigravity et Claude) et des templates (`DATABASE.md`, `AGENTS.md`, `.env.example`, `docker-compose.dev.yml`, `project-mcp.json`).
- **Partage systématique des accès locaux (Logins & Mots de passe)** :
  - Obligation pour `lead-dev` et `ops-quality` de restituer à chaque démarrage local un tableau récapitulatif complet associant chaque rôle (visiteur, user, admin/QA), les URL `.test` en HTTPS, et les identifiants de test en clair (login/email + mot de passe).
  - Ajout d'une section `## Accès locaux (Dev & Test)` dans le template `AGENTS.md` et formalisation dans `pwa-validation` (§ 1bis) et `pwa-developpement` (§ 1 & § 6).

## [2.6.0] — 2026-10-30

### Ajouté
- **Skill `pwa-test-harness`** : Cockpit de développement, spécifications vivantes et banc de tests QA pour PWA Agence Bulles.
- **Double affichage Kanban & Liste** : Vue Kanban (5 colonnes de cycle de vie : `DRAFT` → `READY` → `IN_PROGRESS` → `TESTING` → `DONE`) et vue Liste tabulaire filtrable et triable.
- **Banc d'essai QA interactif** : Formulaires de simulation avec fixtures pré-remplies, marqueurs de statut un-clic (`Succès`, `Échec`, `Reset`), et saisie de notes d'erreur persistantes en base.
- **Persistance & Historique Turso/SQLite** : Schéma SQL standardisé (`project_specs`, `qa_suites`, `qa_scenarios`, `qa_runs`, `qa_results`, `qa_activity_log`).
- **Synchronisation Markdown (`docs/specs/`)** : Script d'ingestion automatique (`assets/scripts/sync-specs.ts`) pour transformer les fichiers `SPEC-XXX.md` existants en spécifications actives et scénarios de validation.
- **Templates de routes et MCP local** : Templates SvelteKit prêts à l'emploi (`+page.svelte`, `+page.server.ts`, `+server.ts`) et configuration MCP de projet local (`project-mcp.json`).

### Modifié
- **Généralisation de la passerelle de paiement** : Suppression de toute référence et dépendance fournisseur spécifique dans la documentation, les agents, les skills et les templates au profit d'une interface de paiement unifiée (sandbox réelle, webhooks signés, réconciliation).
- **Mise à jour du WORKFLOW** : Intégration du cockpit Specs & Tests QA dès la phase 5 et certification obligatoire des scénarios par `ops-quality` en phase 7.
- **Enrichissement des skills** : `pwa-developpement` (scaffold du cockpit) et `pwa-validation` (validation sur banc d'essai local).

## [2.5.1] — 2026-10-20

### Modifié
- **Docker Desktop → OrbStack** (runtime Docker local) dans les 3 emplacements miroir (`~/.config/opencode/skills`, `~/.gemini/config/skills`, dépôt `opencode/skills/`) : `stack-table.md` (Dev local 1er choix), `pwa-developpement/SKILL.md` §6 + template `docker-compose.dev.yml`, `pwa-validation/SKILL.md` §1 (preview Caddy + conteneurs). Tout le reste est inchangé par design : OrbStack est un drop-in — même CLI `docker` / `docker compose`, mêmes permissions agents (`ops-quality` : `docker compose *`).

## [2.5.0] — 2026-10-19

### Ajouté
- **Skill `apple-design`** : Principes d'interaction fluide et de motion physique Apple issus des talks WWDC traduits pour le web et PWA (latence zéro dès `pointerdown`, manipulation directe 1:1, ressorts physiques *springs* interruptibles, transfert de vélocité, flous et typographie optique).
- **Stress-test UI (`break-ui`)** : Checklist `opencode/skills/design-pwa-system/assets/checklists/ui-stress-test.md` pour valider la robustesse de l'UI face aux données réelles hostiles (textes très longs, montants FCFA élevés, formats d'écrans étroits, Dynamic Type).
- **Modélisation des menaces STRIDE (`fabric`)** : Template `opencode/skills/pwa-cadrage/assets/templates/THREAT_MODEL.md` inspiré des patterns Fabric de Daniel Miessler, adapté à l'architecture SvelteKit + Turso (autorisation applicative anti-IDOR) + paiement (signatures HMAC et idempotence) + Cloudflare.
- **Nouvelles commandes & workflows `/threat-model`** : Commande OpenCode (`opencode/commands/threat-model.md`) et workflow Antigravity (`antigravity/workflows/threat-model.md`) pour formaliser la cartographie des risques et de la surface d'attaque.
- **Audit de sécurité & motion renforcé (`pwa-validation`)** : Vérification des signatures HMAC temps constant (`crypto.timingSafeEqual`), idempotence des webhooks de paiement, et conformité motion/latence dans les étapes d'audit.

## [2.4.0] — 2026-09-27

### Ajouté
- **ADR (Architecture Decision Records)** — `pwa-developpement` §3bis définit les **déclencheurs** (choix de base, d'hébergement, de framework, modèle d'autorisation, service externe, changement cassant, révision d'une décision) et les règles : numérotation continue, **immuabilité** (un changement → un nouvel ADR qui remplace l'ancien), rédaction **au moment de la décision**. Template `assets/templates/ADR.md`. Nouvelle commande **`/adr`**. `docs/adr/` ajouté au mapping `AGENTS.md` et à la structure de projet type.
  > Manque comblé : des décisions lourdes (Jèko→paiement, PocketBase→Turso, React→SvelteKit) ne vivaient jusqu'ici que dans des CHANGELOG et des conversations.
- **`docs/AUDIT-CHECKLIST.md`** — audit du setup agents & skills contre la grille « Workflow Agents & Skills (SaaS PWA) » : **45 items** statués (couverts / partiels / manquants / divergences assumées), plan d'intégration en 3 lots, et commande pour relancer l'audit (un compteur qui passe de `0` à `n` = gap comblé).
- **Scaffold enrichi** : chaque nouveau projet crée désormais `.github/` (workflows CI + PR template + 3 templates d'issue) et `docs/adr/`.
- **Élargissement des templates — 10 manques comblés (audit, Lot B)** :
  - `BLUEPRINT.md` : niveau **Epic** → User Story → SPEC ; tableau des **stratégies de cache** par type de ressource (Cache First / Network First / Stale While Revalidate) ; **file d'attente hors ligne** (Background Sync, résolution de conflits, état visible) ; **app shortcuts** ; cibles **RUM p75** en plus du labo.
  - `SPEC-XXX.md` : critères **Étant donné / Quand / Alors** par exigence testable ; **matrice RBAC par rôle** en plus de la matrice par ressource.
  - `DATABASE.md` : **décision multi-tenant obligatoire** (tenant_id partagé / base dédiée / mono-tenant) + où s'applique le filtre + test de non-régression.
  - `mobile-pwa.md` : les **6 états d'interface** exigés — dont *error* (avec action de reprise) et *partiel* (pas d'écran blanc si un widget échoue).
  - `security.md` : **sessions** — HttpOnly, Secure, SameSite, rotation post-authentification, invalidation côté serveur, pas de jeton en localStorage.
  - `pwa-deploiement` §6 : **Sentry** serveur **et** client, alerte sur pic, distinction explicite labo / terrain, cibles p75.
  - `ci.yml` + **`lighthouserc.json`** (nouveau) : **Lighthouse en CI** — Perf ≥ 0.8, a11y ≥ 0.9, LCP/CLS/TBT.
  - `pwa-validation` §2 : **zéro avertissement ignoré** — pas de `eslint-disable` / `# noqa` sans justification écrite.
- **OpenAPI généré depuis les schémas Zod** (`api-best-practices`) : le schéma qui **valide déjà** l'endpoint est enregistré une fois, et la spec en découle — elle ne peut donc pas dériver du code, contrairement à un YAML écrit à la main. Templates `openapi.ts` (registre + génération) et `openapi-route.ts` (`/api/openapi.json`, pré-rendu au build). Rendu sur `/api/docs`, **à protéger en production** : la spec décrit la surface d'attaque.
- **Guide utilisateur** (`docs/USER_GUIDE.md`, template `pwa-developpement`) : destiné aux **utilisateurs finaux**, alimenté quand une spec DONE change un parcours visible. Nomme les éléments tels qu'ils apparaissent à l'écran, et traite le mode hors ligne et les erreurs courantes — ce que l'utilisateur cherchera en premier. Test de complétude : une personne extérieure doit pouvoir accomplir une tâche avec ce document seul.
- **§8 « Documentation vivante »** dans `pwa-developpement` : tableau des déclencheurs (token UI → DESIGN_SYSTEM, champ → DATABASE, route → BLUEPRINT, endpoint → registre OpenAPI, parcours utilisateur → USER_GUIDE, décision → ADR). `/docs-sync` étendu pour contrôler `/api/openapi.json` et le guide utilisateur.

### Modifié
- **Templates d'issue typés** : `issue-bug.md`, `issue-feature.md`, `issue-chore.md` remplacent le template unique de la 2.3.0. Le `bug` reprend le format éprouvé (observé vs attendu, étapes, logs, pistes d'investigation) ; le `feature` introduit les critères **Étant donné / Quand / Alors** ; le `chore` cadre refactor et dette.
- **`PULL_REQUEST_TEMPLATE.md`** propre à ce dépôt : checklist adaptée (frontmatters YAML, assets référencés, JSON, `gitleaks`, sync à blanc, répercussion dans les 3 agents).
- `AGENTS.md` (template projet) : `docs/adr/` ajouté au mapping et aux règles de synchronisation documentaire.
- `docs/AUDIT-CHECKLIST.md` : statuts mis à jour après le Lot B — **36 couverts · 5 partiels · 2 manquants · 2 divergences assumées** (sur 45 items).

### Supprimé
- `assets/templates/issue-template.md` — remplacé par les 3 templates typés. Les 2 références mises à jour, plus aucune occurrence.

### Divergences assumées (documentées, à ne pas « corriger »)
- Branche unique `testing` au lieu d'une branche par tâche — choix solo assumé.
- Déploiement production manuel — jalon humain volontaire.
- Lighthouse sans catégorie « PWA » — retirée depuis Lighthouse ≥ 12 : notre adaptation est à jour, la grille d'audit est datée sur ce point.

## [2.3.0] — 2026-09-26

### Ajouté
- **Gestion des bugs via GitHub Issues obligatoire** (`shared-git-conventions`, `WORKFLOW.md`, agents `lead-dev` et `ops-quality`) : sur tous les projets GitHub, obligation d'ouvrir une Issue (FR ou EN) avant toute résolution, de consigner le suivi des investigations et itérations en commentaires, et de fermer l'Issue une fois le problème résolu et validé.
- **Template d'issue GitHub** (`shared-git-conventions/assets/templates/issue-template.md`) : modèle standardisé comprenant description, comportement observé vs attendu, étapes de reproduction, traces d'erreur et pistes d'investigation.

## [2.2.0] — 2026-09-17

### Ajouté
- **Modèle de frais paiement mesuré** (`api-paiements/assets/reference/frais.md`) : `(montant × 1 %) + 100 FCFA fixes + (montant × taux opérateur)`. Taux opérateur établis par mesure — wave / orange_money / mtn_money / card = **1,50 %**, paystack = **5 %**. Deux pièges documentés : `net_amount` renvoyé par l'API **ignore les frais opérateur** tant que le client n'a pas choisi sa méthode ; les 100 FCFA fixes portent les frais à **52,5 %** sur un paiement à 200 XOF.
- **Calculateur de net** (`api-paiements/assets/scripts/frais-calc.mjs`) : CLI (`node frais-calc.mjs 10000 wave`, `--table`) **et** module importable pour les applications. Affiche le **net**, jamais le brut.
- **Convention des jetons d'agent** (`WORKFLOW.md` + les 6 agents) : emplacement unique `~/.config/opencode/.tokens/`, nommage par portée (service pour un jeton global, `turso-<projet>-<env>` pour un jeton de projet, `<service>-key` / `<service>-secret` pour un service multi-valeurs), permissions 600/700, et vérification de l'environnement avant tout appel de paiement.
- **Serveurs Turso déclarés dans `mcp.servers.json`** : `turso-lodgi-prod`, `turso-lodgi-test`, `turso-brvm-radar-prod`, `turso-brvm-radar-test` — les jetons sont désormais lus depuis `.tokens`, pour OpenCode **et** Antigravity.

### Modifié
- **Référence API paiement réécrite depuis les tests** (`api-paiements/assets/reference/paiement.md`), plus depuis la documentation fournisseur. Huit erreurs de la doc signalées `❌ DOC`, dont l'authentification (`X-API-Key` seul suffit), le champ d'URL (`checkout_url` et `payment_url` coexistent) et le format des frais.
- **Serveurs MCP Turso renommés** `turso-prod` → `turso-lodgi-prod`, `turso-test` → `turso-lodgi-test` : l'ancien nom était ambigu aux côtés de `turso-brvm-radar-prod`, et une méprise entre deux bases est un risque réel.
- **`curl-paiement.sh`** lit les jetons depuis `.tokens` et **affiche l'environnement** (`SANDBOX` / `⚠️ PRODUCTION — ARGENT REEL`) avant tout appel.

### Corrigé
- **paiement MCP — cause racine identifiée** : `SSE error: Invalid content type, expected "text/event-stream"`. paiement renvoie `application/json` sur son flux SSE, ce que le SDK MCP rejette. **Bug côté fournisseur**, sans impact sur l'encaissement (le MCP ne sert qu'à lire la doc et inspecter les erreurs).
- **Serveurs Turso de test désactivés** : les bases `lodgi-test` et `brvm-radar-test` n'existent plus (Turso répond `502 no route configured for host`). Désactivés avec la raison et la procédure de réactivation dans `mcp.servers.json`.
- **Détection OAuth désactivée** pour paiement (`oauth: false`) — il n'expose aucune métadonnée OAuth.

### Vérifié en conditions réelles
- **`success_url` / `error_url`** : redirection confirmée après un paiement effectif (200 XOF, wave). Les URLs sont conservées côté serveur, acceptent des query strings, et ne sont pas exposées dans la page de checkout.
- **`customer.name` / `.email` / `.phone`** : conservés et relus à l'identique.
- **`metadata`** : conservé, mais **enrichi par le serveur** (`exchange_rate`, `original_amount`, `original_currency`).
- **Cloudflare bloque Python** (`403 error 1010 browser_signature_banned`) : `curl` et `fetch` Node passent, un service **Python ne peut pas** appeler paiement directement.
- **Coût des petits montants** : à 200 XOF les frais représentent 52,5 % ; le plancher ~2,5 % n'est atteint qu'au-delà de 50 000 XOF.

## [2.1.0] — 2026-09-17

### Ajouté
- **Cycle de release automatisé avec protection de branche** : formalisation du cycle complet de livraison dans `antigravity/workflows/release.md`, `opencode/commands/release.md` et `opencode/skills/shared-git-conventions/SKILL.md`. La commande et le workflow `/release` enchaînent désormais automatiquement la création de PR (`testing` → `main`), le merge à distance via l'API GitHub, la synchronisation locale, le tag SemVer annoté, la publication de la release GitHub et le réalignement de la branche `testing`.

## [2.0.1] — 2026-09-17

### Corrigé
- **`scripts/sync-skills.sh`** : initialisation automatique des tokens manquants avec `chmod 600` et avertissement console lors de la résolution MCP OpenCode (`resolve_mcp_oc()`). Évite l'erreur bloquante `ConfigInvalidError: bad file reference` au démarrage d'OpenCode lorsqu'un serveur MCP est déclaré dans `mcp.servers.json` avant que son fichier secret ne soit créé.

## [2.0.0] — 2026-09-16

> **Changement cassant** : la passerelle de paiement, la base de données et le framework front changent. Toute spec ou projet écrit avant cette version doit être relu.

### Modifié — Paiements : Jèko + CinetPay → **paiement** (passerelle unique)
- **Référence réécrite** (`api-paiements/assets/reference/paiement.md`) : endpoints, sandbox, statuts, méthodes, payload webhook.
- **Sandbox réelle disponible** (`pk_sandbox_…` / `sk_sandbox_…`) — les règles « hors sandbox » redeviennent opérantes.
- **Piège documenté** : `amount` est un **entier en XOF, minimum 200** — pas des centimes (contrairement à Jèko).
- **Anti-rejeu** : `X-Payment-Timestamp` existe, mais l'exemple officiel ne signe que le corps → incertitude signalée, à clarifier avec le support.
- **5 incohérences de la doc fournisseur** relevées et tracées (signature, retry, rate limits, `payment_url` vs `checkout_url`, `paystack`).
- **MCP paiement** ajouté à `opencode.jsonc` (`https://paiement.ci/api/mcp`) — doc à jour plutôt que recopiée.
- CinetPay supprimé ; `reference/jeko.md`, `reference/cinetpay.md` et `curl-jeko.sh` supprimés, remplacés par `curl-paiement.sh`.
- Factures PDF : plus de contrainte de moteur embarqué (rendu côté serveur Node).

### Modifié — Base de données : PocketBase → **Turso (libSQL)**
- **Turso n'a pas de row-level security** (le RLS est une demande ouverte de libSQL). La perte des API rules de PocketBase est le principal coût de ce changement : **l'autorisation devient applicative**.
- Nouvelle règle structurante : **un seul runtime possède la base et l'autorisation** (server routes SvelteKit) — deux runtimes = deux logiques d'autorisation = IDOR.
- `DATABASE.md` réécrit : matrice d'autorisation obligatoire par table, module `authorize.ts` unique, requêtes scopées.
- Sauvegardes : export logique `turso db shell .dump` (jamais de copie de fichier) ; `backup-r2.sh` et `restore-r2.sh` réécrits.
- Suppression de la console PocketBase des tunnels et de la topologie ; `pocketbase *` retiré des permissions.

### Modifié — Front : React → **SvelteKit**
- `BLUEPRINT.md`, `stack-table.md`, `README.md`, `docker-compose.dev.yml` alignés sur SvelteKit + TypeScript strict + Zod.
- `adapter-node` retenu : runtime Node réel, npm complet (pdf-lib, sharp, R2, Brevo).

### Ajouté
- **Matrice d'autorisation** dans `SPEC-XXX.md` (section 5) et `DATABASE.md` — la contrepartie obligatoire de l'absence de RLS.
- **Jobs planifiés via tâche planifiée Coolify** (SvelteKit n'a pas de scheduler natif) pour la réconciliation paiement.

### Corrigé
- `lead-dev` : `npx`/`node`/`bun`/`curl`/`psql`/`docker`/`coolify`/`gh`/`kill` ne passent plus sans validation ; `ops-quality` passe `edit`/`write` en `deny`.
- `git push --force*` ne couvrait pas `git push origin main --force` → motif élargi.

### Infrastructure
- **Dépôt `agents-skills` rendu public** et **protection de branche `main` activée** : PR obligatoire, force-push et suppression bloqués, admins soumis. Vérifié — le serveur refuse `"Changes must be made through a pull request. Cannot force-push to this branch"`.
- `gitleaks` retenu comme outil de détection de secrets (0 fuite sur 22 commits).

## [1.10.0] — 2026-09-16

### Sécurité
- **Durcissement des permissions des 3 agents** : `npx`/`node`/`bun`, `curl`, `psql`, `docker`, `coolify`, `gh`, `kill` ne passent plus sans validation. `lead-dev` est limité à la lecture Git (`status`/`diff`/`log`/`branch`/`add`/`commit`) ; `ops-quality` passe `edit`/`write` en `deny` (aligne enfin la permission sur la règle « ne corrige jamais le code »).
- **Faille force-push comblée** : le motif `git push --force*` ne couvrait pas `git push origin main --force` (option en fin de commande) — remplacé par `git push*` + `git *` en `ask`. Idem `git reset --hard`, `git clean`, `git branch -D`.
- **Protection `.env` et des tokens d'agent** : les 3 agents refusent la lecture de `*.env` / `*.env.*` et de `~/.config/opencode/.tokens/**` ; `.env.local` reste autorisé pour le dev.
- **`integrations`** : `psql` et `pb` retirés (incohérents avec PocketBase, `pb` inexistant) ; l'édition des `pb_hooks` — code serveur qui manipule l'argent — repasse en validation.

### Ajouté
- **`opencode/WORKFLOW.md`** : référence unique des phases 0–10, des jalons humains (merge `main`, déploiement, migration non locale, appel paiement hors sandbox, suppression de ressource), de l'attribution des tests et du format de relais (3 allers-retours max, puis escalade humaine).
- **Réconciliation des paiements** (`api-paiements/assets/checklists/reconciliation.md`) : job périodique fournisseur ↔ base, détection et traitement des écarts — un webhook perdu signifiait un client débité non crédité.
- **CI GitHub Actions minimale** (`pwa-developpement/assets/configs/ci.yml`) : secrets → lint → typecheck → tests → audit → build, sur chaque PR.
- **Section « Autorisations » obligatoire** dans le template `SPEC-XXX.md` (anti-IDOR) et « tests écrits et verts » dans la DoD.
- **Stratégie offline, mise à jour du service worker et budget de performance** dans le template `BLUEPRINT.md`.
- **Volet données personnelles (loi n°2013-450 / ARTCI)** dans le template `CADRAGE.md`.
- **Migrations + rollback, test de restauration périodique et monitoring** dans le template `RUNBOOK.md`.

### Modifié
- **Attribution des tests** : `lead-dev` et `integrations` écrivent leurs tests, `ops-quality` les exécute et juge la couverture — personne ne les écrivait auparavant.
- **Validation réordonnée** : détection de secrets en étape 0 (bloquante et bon marché), `gitleaks` + `npm audit` + lockfile commité ; merge `main` uniquement via PR avec CI verte.
- **Lighthouse corrigé** : audit sur le build de production servi en HTTPS (certificat Caddy accepté), catégorie « PWA installable » retirée (Lighthouse ≥ 12) → DevTools, `INP` remplacé par `TBT` (métrique terrain vs labo).
- **`impeccable` épinglé en devDependency** au lieu de `npx` à la volée (risque supply chain).
- **Règles webhooks complétées** : signature sur corps brut + comparaison à temps constant, anti-rejeu, 2xx après persistance durable, machine à états, idempotence par contrainte d'unicité en base.
- **Factures PDF et AVIF/WebP hors `pb_hooks`** : PocketBase embarque un moteur JS sans Node.js.
- **Section « Intégration de nouvelles skills » dédupliquée** (3 copies → 1 dans `WORKFLOW.md`).

### Corrigé
- **4 frontmatters YAML invalides** (deux-points non échappé dans la `description`) : `ops-quality.md`, `commands/deploy.md`, `commands/release.md`, `design-ux-flow/SKILL.md`. Celui d'`ops-quality` pouvait invalider l'intégralité de son bloc `permission`.
- **Lien `assets/antigravity/rule.md` cassé** dans `pwa-developpement` (le fichier vit dans la skill `opencode-admin`).

### À trancher
- **React vs SvelteKit** : les templates mentionnent React, le plugin `@sveltejs/opencode` et le MCP Svelte sont actifs. Le défaut est fixé à SvelteKit dans `lead-dev` et `BLUEPRINT.md`, mais les docs React n'ont pas été réécrites.
- **Protection de branche `main`** sur GitHub (PR obligatoire, no force-push) : toujours à activer — c'est la seule protection indépendante des agents.

## [1.9.0] — 2026-09-09

### Ajouté
- **Dev local conteneurisé par défaut (Docker Desktop / Docker Compose)** :
  - **Premier choix systématique** : Lancement des projets locaux via `docker compose -f docker-compose.dev.yml up` pour une isolation totale, parité dev/prod et BDD locale prête sans installation manuelle.
  - **Template `docker-compose.dev.yml`** : Configuration type avec montage de volumes (hot-reload Vite / Hono / Python) et PocketBase local.
  - **Mise à jour des skills & templates** : `stack-table.md`, `pwa-developpement`, `pwa-validation` (Caddy reverse-proxy vers conteneurs Docker).

## [1.8.0] — 2026-08-23

### Ajouté
- **Intégration officielle de Python dans la Stack Agence Bulles** :
  - **Architecture Polyglotte** : PWA/Frontend ultra-léger (Vite, React, Tailwind) + API Web (Hono/PocketBase) + Cerveau Data/IA (Python FastAPI, Celery, scripts d'ingestion).
  - **Conventions & Qualité Python (`pwa-developpement`, `style-code.md`)** : Python 3.12+, typage strict `typing`, schémas **Pydantic v2**, handlers asynchrones `async def`, outillage **Ruff** + uv/pyproject.toml.
  - **Validation & Tests (`pwa-validation`)** : Intégration de `pytest`, `ruff check` et `mypy`/`pyright` dans la chaîne de validation.
  - **Déploiement Coolify (`pwa-deploiement`, `stack-table.md`, `BLUEPRINT.md`)** : Conteneurisation Docker multi-stage (`python:3.12-slim` + Uvicorn) pour micro-services d'IA, OCR, calculs financiers et pipelines de données.

## [1.7.1] — 2026-08-23

### Ajouté
- **Serveur MCP Coolify (`coolify`)** : ajout de l'instance Coolify (`https://home.agencebulles.net/mcp`) dans `mcp.servers.json` et `mcp-servers.md`. Résolution sécurisée via `~/.config/opencode/.tokens/coolify` (chmod 600) et synchronisation vers OpenCode et Antigravity.
- **Alignement Antigravity CLI (`agy`)** : synchronisation du plugin `~/.gemini/antigravity-cli/plugins/agence-bulles` avec les 3 agents modernes (`lead-dev`, `ops-quality`, `integrations`), les 12 skills à jour et `GEMINI.md`.

### Corrigé
- **Suppression référence orpheline `n8n`** : purge de `n8n` dans `mcp.servers.json` et `~/.config/opencode/opencode.jsonc` (qui bloquait le lancement d'OpenCode suite au retrait du fichier de token `~/.config/opencode/.tokens/n8n`).
- **Purge anciens agents Antigravity CLI** : suppression des 14 agents obsolètes (`maestro`, `chef-pwa`, `architecte`, `brvm-analyste`, etc.) et 34 anciennes skills dans `~/.gemini/antigravity-cli/plugins/agence-bulles` avec backup préalable.

## [1.7.0] — 2026-08-23

### Modifié
- **Renommage `migration-opencode/` → `opencode/`** : refactor de l'écosystème OpenCode — l'historique de migration devient le dossier canonique `opencode/` (skills, agents, commandes, `mcp.servers.json`, `sync-skills.sh`, README).
- **`mcp.servers.json`** : suppression des serveurs MCP Supabase (`supabase`, `supabase-local`) — MCP Supabase n'est plus utilisé dans l'écosystème (accès via CLI/API), configuration allégée.

### Corrigé
- **Décomptes écosystème** : correction du nombre de skills synchronisées (**12**) et de commandes/workflows (**8**) dans `opencode/README.md`.
- **Chemins de backup** : correction des références — les backups sont centralisés dans `~/.config/opencode-backups/bak/<date>` (plus `~/backups/`).

### Nettoyage
- **Centralisation des backups** : les sauvegardes avant refactoring sont regroupées sous `~/.config/opencode-backups/bak/<date>` (`chore(backup)`).
- **`.gitignore`** : exclusion des fichiers de config locaux générés (`.claude/`, `.gemini/`, `.ignore`, `.mcp.json`, `AGENTS.md`, `GEMINI.md`, `mcp-servers.md`, `opencode.json`) pour éviter qu'un `git add -A` les committe — ces fichiers sont propres à chaque machine et jamais versionnés.

## [1.6.0] — 2026-08-22

### Ajouté
- **Standards de Scalabilité & Forte Charge** :
  - **Stack & Architecture** : Directives de dimensionnement selon le trafic (PocketBase WAL pour <100 rps, PostgreSQL + PgBouncer pour fortes écritures, Turso pour Edge), cache Redis/Upstash, queues asynchrones (BullMQ).
  - **Optimisation Base de Données (`DATABASE.md`)** : Indexation chirurgicale (B-tree sur FK, composites, partiels), interdiction du `OFFSET/LIMIT` profond au profit de la **pagination par curseur (keyset)**, connection pooling strict, profilage `EXPLAIN ANALYZE`.
  - **Code & Backend (`pwa-developpement`, `style-code.md`)** : I/O non bloquantes, déchargement des tâches lourdes (PDF, emails, webhooks) en tâche de fond, interdiction stricte du `SELECT *` et des requêtes N+1.
  - **API Best Practices (`api-best-practices`, `api-review.md`)** : Rate limiting distribué, cache HTTP (`ETag`, `Cache-Control`), endpoints asynchrones `202 Accepted` pour gros calculs/exports.
  - **Validation Pré-commit (`pre-commit.md`)** : Validation des index BDD, anti-N+1 et temps de latence P95.

## [1.5.0] — 2026-08-22

### Ajouté
- **Centralisation des skills tierces dans `opencode/skills/`** : plannotator-annotate / plannotator-last / plannotator-review (annotation UI) + supabase / supabase-postgres-best-practices (officielles Supabase) → 17 skills synchronisées vers OpenCode ET Antigravity.
- **MCP locaux Turso dev (lodgi) dans `mcp.servers.json`** : `turso-master-local`, `turso-tenant-ivoire`, `turso-cloud` (désactivé) — config projet préservée et centralisée.

### Modifié
- **`sync-skills.sh`** : support des variables d'environnement (`environment` → `environment` pour OpenCode, `env` pour Antigravity) pour les serveurs MCP locaux.
- **README** : comptage skills 12 → 17.

### Nettoyage
- Suppression des skills/MCP/agents locaux dans les dossiers projets (`/Users/silveremeya/Projets`) : `.claude`, `.cursor`, `.agents`, `.opencode`.
- Purge des artefacts gérés dans `~/.gemini/config`, `~/.gemini` et `~/.config/opencode` (skills, agents, commandes, workflows, archives, plugins).
- Sécurisation `~/.agents/mcp_config.json` (secrets en clair supprimés — tokens déjà dans `~/.config/opencode/.tokens/` chmod 600).
- Backup complet avant nettoyage : `~/backups/cleanup-agents-20260822/`.


> Versioning SemVer — les changements notables sont listés par version.

## [1.4.0] — 2026-08-22

### Ajouté
- **Commandes OpenCode `audit.md` et `new-pwa.md`** : parité 8/8 avec les workflows Antigravity.
- **Source de vérité MCP `opencode/mcp.servers.json`** : standardisation des serveurs MCP (Notion, GitHub, n8n, Supabase, Brevo) avec résolution sécurisée des tokens sans secret en clair.
- **Option `--local` dans `sync-skills.sh`** : permet de synchroniser directement depuis le workspace local sans passer par le cache GitHub.

### Modifié
- **Agents Antigravity (`lead-dev`, `integrations`, `ops-quality`)** : correction des outils déclarés (`glob_search` → `find_by_name`, ajout des outils système `write_to_file`, `list_dir`, `search_web`, `invoke_subagent`, `send_message`).
- **`sync-skills.sh`** : fusion intelligente des configurations MCP pour préserver les serveurs existants (ex. Turso) et mise à jour du comptage (12 skills, 8 workflows/commandes).

## [1.3.0] — 2026-08-22

### Ajouté
- **Skill `design-ux-flow`** : méthodologie UX en 10 étapes pour PWA — problème chirurgical, fonctionnalité principale unique, user flow réaliste, navigation orientée utilisateur, micro-victoires, notifications ciblées, onboarding couloir. S'articule entre `pwa-cadrage` (étapes 1-3) et `design-pwa-system` (persistance visuelle).

### Modifié
- **`design-pwa-system`** : référence croisée vers `design-ux-flow` en amont du design visuel (parcours UX d'abord).

## [1.2.0] — 2026-08-20

### Ajouté
- **`ops-quality` (Antigravity + OpenCode)** : nouvelle capacité « Lancement des serveurs locaux » à la demande — démarrage du serveur dev + base de données (PocketBase/Turso) en arrière-plan, activation Caddy pour les URLs `.test` (`caddy run` / `caddy reload`), vérification de disponibilité et affichage d'un tableau récapitulatif (service, lien `.test`, accès dev, description ; identifiants depuis `.env`/`RUNBOOK.md`/`AGENTS.md`, jamais de secrets de prod).
- **`ops-quality` (Antigravity)** : `commandExecutionPolicy` `sandbox` → `auto` pour permettre le lancement de serveurs persistants (cohérent avec `lead-dev`).
- **`ops-quality` (OpenCode)** : permissions `docker *`, `pocketbase *`, `kill *` pour la gestion des services locaux.

### Modifié
- **`workflow-projet-vibe-code.md`** : nettoyage des références aux anciens agents (`architecte`, `chef-pwa`, `pwa-tester`, `gestionnaire-git`) → `lead-dev` (développement) et `ops-quality` (validation + livraison) dans le modèle de SPEC et les tâches d'exécution.

## [1.1.0] — 2026-08-20

### Ajouté
- **Skill `design-3d`** : visuels 3D procéduraux Three.js depuis une image (wrapper léger img2threejs, héros produits/objets animés).
- **`design-pwa-system`** : 3 nouveaux assets de référence — `brief-inference.md` (Design Read avant de coder), `dials.md` (VARIANCE/MOTION/DENSITY + presets), `design-md-library.md` (15 références DESIGN.md de sites réels, par lien).
- **`pwa-validation`** : tests E2E playwright-cli (nouvelle checklist `e2e.md`) + audit design automatisé `npx impeccable detect` dans la séquence de validation.
- **`ops-quality`** : workflow enrichi — étapes E2E (playwright-cli) et audit design (impeccable) avant Lighthouse ; permission `playwright-cli *`.

### Modifié
- README : liste des skills 10 → 11.

### Sources externes référencées (non copiées)
- taste-skill (Leonxlnx) — mécanique brief inference + dials, condensée.
- impeccable (pbakaus) — outil CLI `detect` (npm), 59 règles déterministes.
- playwright-cli (microsoft) — tests E2E (npm global).
- awesome-design-md (voltagent) — bibliothèque DESIGN.md par liens.
- img2threejs — pipeline 3D, cloné pour la skill `design-3d`.
