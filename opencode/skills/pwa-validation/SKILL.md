---
name: pwa-validation
description: Validation complete d'une PWA avant commit et deploiement (tests locaux via Caddy https, lint, typecheck, tests unitaires, build, Lighthouse, a11y, securite, checklist pre-commit). Utiliser avant chaque livraison Git ou release (via ops-quality). Pour le cockpit interactif de developpement et suivi des specs, voir pwa-test-harness.
license: MIT
compatibility: opencode, antigravity, claude
metadata:
  audience: ops-quality
  domain: validation
---

# pwa-validation

## Ce que je fais
- Exécute la séquence complète de validation d'une PWA avant commit.
- Centralise l'ancienne skill pwa-tests-locaux + audits a11y/SEO/sécurité.

## 1. Preview locale — Caddy, Docker OrbStack & Registre des ports
- **Lancement obligatoire** : Pour voir et tester le site en local, lancer **TOUJOURS via Docker et OrbStack** (`docker compose -f docker-compose.dev.yml up`). Jamais de serveur nu sur la machine hôte.
- **Auto-démarrage forcé de Caddy** : Vérifier si Caddy tourne (`pgrep -f caddy`). S'il est arrêté, le démarrer automatiquement en arrière-plan :
  ```bash
  caddy run --config ~/.config/caddy/Caddyfile &
  ```
- **Vérification et assainissement de `/etc/hosts`** : Avant tout démarrage ou test local, vérifier impérativement que les hôtes (`<projet>.test`, `<projet>.local`, et sous-domaines) sont enregistrés dans `/etc/hosts` (sur `127.0.0.1` et `::1`). Si un host manque, l'ajouter et s'assurer que le fichier `/etc/hosts` ne présente aucune erreur de syntaxe ni conflit d'adresses.
- **Registre des ports anti-doublon (`~/Projets/PROJECTS_REGISTRY.md`)** : Consulter systématiquement ce répertoire partagé pour identifier ou réserver le port hôte unique sans chevauchement.
- **Création automatique du site local (.test & .local)** : Si le bloc n'existe pas dans `~/.config/caddy/Caddyfile`, l'ajouter automatiquement :
```caddy
mon-projet.test, mon-projet.local, mon-projet.localhost {
    tls internal
    reverse_proxy localhost:<PORT_RESERVE>
}
```
- Recharger après modification : `caddy reload --config ~/.config/caddy/Caddyfile`.
- **Ne jamais tester via `http://localhost:<port>`** — toujours le domaine `.test` (HTTPS local automatique).
- Config de référence : `assets/configs/Caddyfile.test`.

## 1bis. Restitution systématique des identifiants locaux (Logins & Mots de passe via docs/credentials.md)
- **Règle absolue à chaque lancement local ou demande d'accès** : Dès que les serveurs locaux ou le build de preview sont démarrés, ou dès qu'une tâche nécessite des accès, **se référer obligatoirement à `docs/credentials.md`**. L'agent doit obligatoirement restituer à l'utilisateur un tableau clair contenant l'URL `.test` ET les identifiants de connexion locaux (login/email + mot de passe en clair).
- **Mêmes comptes de test tout au long du dev** : utiliser impérativement les mêmes comptes de test locaux.
- **Si `docs/credentials.md` n'existe pas** : le créer immédiatement (template `credentials.md`) et le maintenir à jour à chaque modification d'accès.
- **Ne jamais laisser le champ login/mdp vide ou omis** : les identifiants doivent être extraits prioritairement de `docs/credentials.md` (ou à défaut de `AGENTS.md` section « Accès locaux », `.env.local` ou `scripts/seed`).
- Tableau standard attendu en réponse :

| Interface / Rôle | URL `.test` | Login / Email | Mot de passe | Usage / Périmètre |
| :--- | :--- | :--- | :--- | :--- |
| **Front public** | `https://<projet>.test` | — | — | Parcours visiteur / public |
| **Utilisateur standard** | `https://<projet>.test/login` | `user@<projet>.test` | `user123` | Compte de test avec seed |
| **Super Admin / QA** | `https://<projet>.test/admin` | `admin@<projet>.test` | `admin123` | Administration applicative |
| **Cockpit Specs** | `https://<projet>.test/admin/specs` | *(accès libre local `.test`)* | *(Super Admin en prod)* | Suivi Kanban/Liste des specs |
| **Banc QA direct** | `https://<projet>.test/admin/test` | *(accès libre local `.test`)* | *(Super Admin en prod)* | Exécution des Test Cases QA |

- *Sécurité* : `docs/credentials.md` est un **fichier local uniquement, obligatoirement exclu du versioning Git (`.gitignore`) et JAMAIS commité**. Ces identifiants concernent exclusivement des comptes de dev/test locaux factices. Aucun secret de production ne doit jamais être affiché.

## 2. Séquence de validation (dans l'ordre, chaque étape doit passer)
0. **Détection de secrets EN PREMIER** — bloquante et bon marché : inutile de lancer Lighthouse si une clé est commitée.
   - `gitleaks detect --source . --redact` (couvre aussi l'historique Git ; `brew install gitleaks` si absent).
   - Fallback grep : `sk-`, `AKIA`, `ghp_`, `password=`, `SECRET`, `TOKEN`.
   - `npm audit --audit-level=high` + vérifier que le lockfile est commité.
1. **Lint** : `npm run lint` (ESLint / Biome) + `ruff check .` (si backend Python)
   - **Zéro avertissement ignoré** : ni `// eslint-disable`, ni `# noqa`, ni règle désactivée sans justification **écrite à côté de la ligne**. Un `disable` muet est un lint qui ne lint plus.
2. **Typecheck** : `npm run typecheck` (TS) + `mypy .` / `pyright` (Python si configuré)
3. **Tests unitaires** : `npm test` + `pytest` (si micro-services Python) — écrits par `lead-dev` / `integrations`, pas par `ops-quality`
4. **Build** : `npm run build` sans erreur ni warning bloquant
5. **Preview (100 % Docker/OrbStack)** : servir le **build de production** (`docker compose -f docker-compose.preview.yml up --build` ou `--profile preview`, build `adapter-node` en conteneur — zéro serveur nu sur l'hôte) via Caddy en **`https://mon-projet.test`** — jamais `localhost`, jamais le serveur de dev (scores non représentatifs).
6. **Banc QA & Validation Test Cases (`docs/tests/SCENARIOS-XXX-*.md` + `<projet>.local.db`)** : lire directement `<projet>.local.db` (`qa_scenarios`, `qa_results.steps_results_json`, `qa_comments`) et vérifier sur `https://mon-projet.test/admin/test` + Playwright. Exiger **`100 %` des `P0_BLOCKING`** au vert (`PASS`, hors étapes `NOT APPLICABLE` justifiées) et rapporter le ratio `P0`/`P1` passés/total ; consigner tout `FAIL` en base et ouvrir une Issue GitHub si bloquant.
7. **Tests E2E** : `playwright-cli` — parcours réels (auth, paiement, CRUD, hors-ligne), screenshots succès/échec. Checklist : `assets/checklists/e2e.md`
8. **Audit design automatisé** : `impeccable detect <src>` — 59 règles déterministes anti-slop ; sortie `--json` CI-friendly. **Épingler en devDependency** (`npm i -D impeccable`) — pas de `npx` à la volée sur un paquet non épinglé.
   - Si la landing utilise `scroll-craft` : exécuter `shoot.mjs --url https://mon-projet.test` (desktop, mobile `390×844`, `reduced-motion`) pour vérifier *dead scroll*, *cues*, contraste sur vidéo et générer `sheet.png`.
9. **Lighthouse**, sur le build de prod servi en **HTTPS** :
   `npx lighthouse https://mon-projet.test --view --chrome-flags="--ignore-certificate-errors"`
   - Le Chrome lancé par Lighthouse doit accepter le certificat `tls internal` de Caddy, sinon l'audit échoue.
   - Cibles : Performance ≥ 80 (LCP < 2.5 s) · Accessibilité ≥ 90 · CLS < 0.1 · **TBT < 200 ms**.
   - ⚠️ La catégorie **« PWA installable » n'existe plus dans Lighthouse ≥ 12** → vérifier l'installabilité via la checklist PWA et le panneau Application de Chrome DevTools.
   - ⚠️ **INP** est une métrique terrain, non mesurable dans un audit de navigation : utiliser **TBT** comme proxy en labo.
10. **Test hors-ligne** : DevTools → Application → Service Workers → Offline → page de repli + fonctions de base

## 3. Audit accessibilité & Motion (a11y)
- Contraste ≥ 4.5:1 (WCAG AA) ; focus visible ; navigation clavier et tactile
- ARIA ; labels sur icônes ; `prefers-reduced-motion` et `prefers-reduced-transparency`
- Audit motion : réactivité instantanée à 0ms sur `pointerdown`, animations interruptibles, pas de blocage du thread principal (60/120 FPS, GPU-only `transform`/`opacity`), conforme aux règles `apple-design`
- Checklist : `assets/checklists/a11y.md`

## 4. Audit SEO
- Title unique + meta description < 160 car. ; OpenGraph / Twitter Cards
- robots.txt, sitemap.xml ; données structurées JSON-LD
- Checklist : `assets/checklists/seo.md`

## 5. Audit sécurité (complète l'étape 0)
- **Secrets & Dépôt** : `gitleaks` (historique Git inclus) ; `.env`, `docs/credentials.md` et base locale (`*.local.db`, `*.db`, `*.sqlite*`) non commités (vérifier `.gitignore`) ; aucun token dans logs/commentaires
- **Dépendances** : `npm audit` + lockfile commité
- **OWASP Top 10 & STRIDE** : injection (SQL/shell/NoSQL), XSS, IDOR (Turso sans RLS → vérification propriétaire serveur systématique), modélisation des menaces (`pwa-cadrage/assets/templates/THREAT_MODEL.md`)
- **Paiements & Webhooks** : signature HMAC vérifiée avec `crypto.timingSafeEqual`, idempotence transactionnelle (`processed_events`)
- **PWA** : SW scope trop large, cache poisoning, permissions manifest excessives, HTTPS obligatoire, CSP restrictive, headers (X-Frame-Options, X-Content-Type-Options, Referrer-Policy), CORS explicite
- **Données** : pas de données sensibles en clair dans localStorage/IndexedDB ; transmission chiffrée
- Checklist : `assets/checklists/security.md`

## 6. Checklist pré-commit
- Lint + typecheck OK · tests OK · build OK · PWA installable · hors-ligne OK · cibles tactiles ≥ 44px · contraste ≥ 4.5:1 · pas de scroll horizontal · aucun secret dans le code
- Checklist : `assets/checklists/pre-commit.md`

## 7. Audit périodique du workflow (`/audit-workflow`)
- Contrôle déterministe (0 token) de la présence documentaire et de l'ordre des phases 0 → 10 via `node ~/Projets/agents-skills/scripts/audit-workflow.mjs .` :
  - **Local** : déclenché automatiquement par le hook `Stop` à cooldown (`hooks/audit-workflow-hook.mjs`, max 1× / 4h, silencieux si conforme).
  - **CI GitHub** : copier `assets/configs/workflow-audit.yml` dans `.github/workflows/workflow-audit.yml` (PR vers `main` + cron hebdomadaire).

## 8. Verdict
- ✅ **Prêt à commiter** → cycle Git (branche testing, commit conventionnel, tag, release) via ops-quality.
- ⚠️ **Corrections requises** → lister les points bloquants priorisés, retourner à `lead-dev` (ne pas corriger soi-même).
- ⛔ **Blocage sécurité** → ne pas commiter, ne pas tagger/release tant que levé.

## Règles
- Ne pas modifier le code applicatif — signaler puis livrer.
- Outils externes : `playwright-cli` — paquet **`@playwright/cli`** (le paquet npm `playwright-cli` est déprécié) ; `impeccable` — à épingler en devDependency.

## Assets
- `assets/checklists/pre-commit.md`
- `assets/checklists/security.md`
- `assets/checklists/seo.md`
- `assets/checklists/a11y.md`
- `assets/checklists/e2e.md`
- `assets/configs/Caddyfile.test`
