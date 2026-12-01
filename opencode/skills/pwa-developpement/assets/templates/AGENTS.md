# <Nom du projet> — Configuration

> Point d'entrée unique IA. Charger uniquement le fichier `.md` nécessaire à la tâche (faible consommation de tokens).
> ⚪ Règles de PROJET (ce fichier) — lues par OpenCode. Antigravity : voir section « Compatibilité Antigravity » en bas.

## Index & mapping des fichiers
| Fichier | Emplacement | Rôle |
|---------|-------------|------|
| AGENTS.md | Racine | Ce fichier — index, règles, contraintes |
| CADRAGE.md | docs/CADRAGE.md | Personas, KPIs, monétisation, scope MVP |
| BLUEPRINT.md | docs/BLUEPRINT.md | Stack, flux de données, routes API, webhooks, jobs |
| THREAT_MODEL.md | docs/THREAT_MODEL.md | Modélisation des menaces STRIDE & surface d'attaque |
| DATABASE.md | docs/DATABASE.md | Schéma, règles d'accès, migrations |
| DESIGN_SYSTEM.md | docs/DESIGN_SYSTEM.md | Tokens CSS, palette, layout signature PWA |
| SPEC-XXX.md | docs/specs/SPEC-XXX.md | Spec unitaire par fonctionnalité (synchro `/admin/specs`) |
| SCENARIOS-XXX.md | docs/tests/SCENARIOS-XXX.md | Test Cases Agile tabulaires (synchro `/admin/test`) |
| ADR-NNNN.md | docs/adr/ | Décisions d'architecture — immuables, une par décision structurelle |
| ROADMAP.md | Racine | Jalons court/moyen/long terme |
| README.md | Racine | Build, setup Caddy local, variables, lancement |
| CHANGELOG.md | Racine | Versions sémantiques + notes de release |
| credentials.md | docs/credentials.md | Accès & comptes tests locaux (**fichier local non commité, exclu git**) |
| USER_GUIDE.md | docs/USER_GUIDE.md | Guide **utilisateur final** — tâches, hors ligne, FAQ |
| RUNBOOK.md | docs/RUNBOOK.md | Déploiement Coolify, proxy Cloudflare, backups R2, migrations, rollback, monitoring |
| ci.yml | .github/workflows/ci.yml | CI bloquante sur PR (secrets, lint, typecheck, tests, build) |

## Configuration projet
- PORT=`<port_reserve_issu_de_PROJECTS_REGISTRY.md>`
- CADDY_URL=`https://<projet>.test` (alias `https://<projet>.local`)
- HOSTS_MAPPING=`127.0.0.1 <projet>.test <projet>.local` (inscription obligatoire dans /etc/hosts)
- DEV_CMD=`docker compose -f docker-compose.dev.yml up`  # Dev quotidien via Docker et OrbStack
- PREVIEW_CMD=`docker compose -f docker-compose.preview.yml up --build`  # Build prod (adapter-node) pour Lighthouse / ops-quality
- HEALTH_CHECK=`curl -s -o /dev/null -w "%{http_code}" http://localhost:<PORT>`
- KILL_CMD=`lsof -ti :<PORT> | xargs kill -9 2>/dev/null; echo "Port <PORT> freed"`
- LOCAL_DB=`<projet>.local.db`
- DB_RESET_CMD=`rm -f <projet>.local.db && npm run db:migrate`

## Accès locaux (Dev & Test)
> Identifiants factices de développement. Référence absolue : `docs/credentials.md` (local uniquement, non commité). À restituer obligatoirement à chaque lancement des serveurs locaux.
| Rôle / Interface | URL d'accès | Login / Email | Mot de passe | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Front public** | `https://<projet>.test` | — | — | Parcours libre visiteur |
| **Utilisateur standard** | `https://<projet>.test/login` | `user@<projet>.test` | `user123` | Compte de test avec données seed |
| **Super Admin / QA** | `https://<projet>.test/admin` | `admin@<projet>.test` | `admin123` | Administration applicative |
| **Cockpit Specs** | `https://<projet>.test/admin/specs` | *(accès libre local `.test`)* | *(Super Admin en prod)* | Suivi Kanban/Liste des specs liées à `<projet>.local.db` |
| **Banc de Tests QA** | `https://<projet>.test/admin/test` | *(accès libre local `.test`)* | *(Super Admin en prod)* | Exécution des Test Cases (PASS/FAIL/N/A) liés à `<projet>.local.db` |

## Règle de chargement sélectif
- Ne lire QUE le fichier `.md` requis pour la tâche en cours.

## Règle de synchronisation documentaire immédiate (Living Documentation)
- Tokens UI/boutons/inputs/palettes → mettre à jour `docs/DESIGN_SYSTEM.md`
- Champs/tables/relations/règles d'accès → mettre à jour `docs/DATABASE.md`
- Routes API/payloads/webhooks/jobs → mettre à jour `docs/BLUEPRINT.md`
- Décision structurelle tranchée → écrire un **ADR** dans `docs/adr/` (immuable, jamais réécrit)
- Endpoint d'API ajouté/modifié → l'enregistrer dans le **registre OpenAPI** (généré depuis les schémas Zod)
- Parcours **visible par l'utilisateur** modifié → mettre à jour `docs/USER_GUIDE.md`
- Variable d'environnement ajoutée/modifiée → mettre à jour `.env.example` + ce mapping

## Directives de style
- Ultra-léger : listes à puces dans tous les `.md`, zéro texte superflu.
- Typage strict TypeScript ; fonctions pures ; pas d'`any` silencieux.
- Respect du Layout Signature PWA (Top App Bar, Bottom Navigation, FAB).
- Cibles tactiles ≥ 44px ; safe areas ; contraste WCAG AA ; mode sombre.
- **Budget de performance** : JS initial < 150 KB gzip ; images AVIF/WebP ; cible réseau lent (3G). Toute régression bloque la PR.

## CI & jalons humains
- CI : `.github/workflows/ci.yml` — secrets → lint → typecheck → tests → audit → build, sur chaque PR.
- Merge `main` **uniquement via PR** (CI verte + validation humaine) — jamais de merge local.
- ⛔ **STOP — validation humaine requise** avant : toute modification IA d'une Spec (`SPEC-XXX`/`project_specs`) ou d'un Test Case (`SCENARIOS-XXX`/`qa_scenarios`) existant ou validé · merge `main` / tag / release · déploiement staging et prod · migration non locale · appel à une API de paiement hors sandbox · suppression de ressource.

## Interdictions strictes
- ❌ Aucun emoji dans l'interface (sauf demande explicite)
- ❌ Aucune autre bibliothèque d'icônes que celle choisie (Lucide/Tabler/Phosphor/React/Remix)
- ❌ Aucune image non compressée en AVIF/WebP avant upload R2
- ❌ Aucune base de données locale commitée (`*.local.db`, `*.db`, `*.sqlite*` obligatoirement dans `.gitignore`)
- ❌ Aucun fichier d'identifiants commité (`docs/credentials.md` obligatoirement dans `.gitignore`)
- ❌ Aucune modification directe sur `main` (travailler sur `testing`)
- ❌ Aucun secret en clair (clés API, tokens, URLs de BDD)

## Agents autorisés
- `lead-dev` : dev, build, fix, doc
- `ops-quality` : validation avant commit, git, releases, déploiement
- `integrations` : paiements, webhooks, emails, R2, scripts DB, n8n

## Compatibilité Antigravity
- 🟦 OpenCode lit ce `AGENTS.md` (racine projet).
- 🟩 Antigravity ne lit PAS `AGENTS.md` : créer des rules projet dans `.agents/rules/*.md` (mêmes règles, format Antigravity) — template : `assets/antigravity/rule.md` (skill agents-skills-admin).
- 🟩 Règles globales Antigravity : `~/.gemini/GEMINI.md` (équivalent global de ce fichier).
- ⚪ Contenu du projet (`docs/*.md`, specs, conventions) : indépendant de l'outil — identique partout.
