---
name: shared-git-conventions
description: Conventions Git/GitHub Agence Bulles — flux 3 branches (testing, staging pré-prod, main prod), commits Conventional Commits, versioning SemVer, gestion des bugs via GitHub Issues (création avant fix, suivi, clôture), notes de release et descriptions de PR via gh CLI. À utiliser pour toute opération de versioning (via ops-quality).
license: MIT
compatibility: opencode, antigravity
metadata:
  audience: ops-quality
  domain: git
---

# shared-git-conventions

## Ce que je fais
- Applique les conventions Git/GitHub de l'écosystème Agence Bulles (workflow solo, pas de PR review heavy).

## Règle absolue : jamais de modification directe sur `main`
- `main` = branche protégée, ne reçoit que des merges.
- **`testing`** : branche de développement et de tests (travail quotidien).
- **`staging`** : branche de **pré-production**, connectée à l'instance Coolify staging (`agencebulles-testing`).
- **`main`** : branche de **production**, protégée (ne reçoit que des merges via PR).
- Workflow : `testing (dev & tests) → PR → staging (pré-prod Coolify) → PR → main (prod) → tag → release`.

## Vérification obligatoire avant toute modification
1. `git branch --show-current`
2. Si `main` → `git checkout -b testing` (ou basculer)
3. Si ni `main` ni `testing` → `git checkout testing` puis merger/abandonner
4. Si `testing` → continuer

### Exceptions autorisées sur `main`
- README.md (tagline, liens, badges) · .gitignore · AGENTS.md · fichiers CI/CD
- Tout le reste (src/, components/, pages/, api/, services/) → sur `testing`.

## Convention de nom de branche (si branche dédiée nécessaire)
`feat/<sujet>` · `fix/<bug>` · `docs/<sujet>` · `style/<sujet>` · `refactor/<sujet>` · `perf/<sujet>` · `test/<sujet>` · `chore/<maintenance>`

## Commits (Conventional Commits)
- Format : `type(scope): résumé court à l'impératif` — types : feat, fix, docs, style, refactor, perf, test, chore.
- Corps obligatoire : le POURQUOI, pas le COMMENT.

## Versions (SemVer)
- MAJOR = changement cassant · MINOR = nouvelle fonctionnalité · PATCH = correctif.
- Proposer le bump adapté + mettre à jour `CHANGELOG.md` (template `assets/templates/CHANGELOG.md`).

## Merge & pull (PR obligatoire vers `staging` et `main`)
- `main` et `staging` sont promues **uniquement via Pull Request GitHub** (CI verte + validation humaine) :
  1. Push de `testing` : `git push origin testing`
  2. Création de la PR `testing` → `staging` (`gh pr create --base staging --head testing`) avec description (contexte, changements, validation) puis merge après CI verte (`gh pr merge --merge`) pour valider en pré-production Coolify.
  3. Création de la PR `staging` → `main` (`gh pr create --base main --head staging`) avec description complète.
  4. Merge de la PR sur GitHub (`gh pr merge --merge`).
  5. Récupération sur `main` local : `git checkout main && git pull origin main`.
  6. Tagger (`git tag -a vX.Y.Z -m "..."`) + pusher le tag (`git push origin vX.Y.Z`).
  7. Créer la release GitHub (`gh release create`).
  8. Réaligner `staging` et `testing` : `git checkout staging && git merge main && git push origin staging && git checkout testing && git merge staging && git push origin testing`.

## PR & releases
- Description de PR : contexte, changements, impact, tests effectués → template `assets/templates/PR-template.md`.
- Notes de release : regroupées par type, langage orienté utilisateur → template `assets/templates/release-notes.md`.
- Enchaînement automatique : dès qu'une release ou un merge vers `main` est demandé, exécuter le cycle complet (PR → merge GitHub → pull `main` → tag → release GitHub → réalignement `testing`).

## Gestion des bugs & incidents (GitHub Issues)
- **Seuil (quand ouvrir)** :
  - **Obligatoire** : bug/régression signalé (utilisateur ou `/admin/test`), `⛔` ou `⚠️` récurrent lors de `/validate`, erreur non résolue dès la **1re tentative**, incident staging/prod.
  - **Exclu** : micro-erreurs locales corrigées immédiatement pendant l'édition (lint, typo, typecheck).
- **Workflow `/fix`** : ouvrir/rattacher l'Issue **avant** de modifier le code ; utiliser `.github/ISSUE_TEMPLATE/{bug,feature,chore}.md` si présents.
- **Traçabilité** : consigner en commentaires les pistes explorées, échecs intermédiaires et cause racine.
- **Clôture** : fermer après validation (`Closes #<id>` dans la PR ou commentaire de synthèse).
- **Outils** : CLI `gh` en priorité (`gh issue create`, `gh issue comment`, `gh issue close`), sinon MCP GitHub (lecture seule si besoin).

## GitHub : `gh` CLI en priorité (pas de formulaire interactif MCP)
- Utiliser la CLI `gh` (`gh pr create`, `gh pr merge`, `gh issue create`, `gh release create`) plutôt que les outils d'écriture MCP GitHub afin d'éviter le rendu de formulaires interactifs invisibles dans l'interface.
- Réserver le MCP GitHub aux lectures (`list_*`, `get_*`) si nécessaire.

## Sécurité
- `git push`, merge de PR et création de release nécessitent l'accord explicite de l'utilisateur.
- `git push --force` et `git rebase -i` : interdits (permissions deny sur ops-quality).
- **Exclusion stricte Git (`.gitignore`)** : `.env`, `docs/credentials.md` (identifiants locaux de test) et les bases SQLite directes (`*.local.db`, `*.db`, `*.sqlite*`) ne doivent **JAMAIS** être commités ni suivis par Git. Vérifier avant tout commit.

## Assets
- `assets/templates/PR-template.md`
- `assets/templates/issue-bug.md` — à copier vers `.github/ISSUE_TEMPLATE/bug.md`
- `assets/templates/issue-feature.md` — à copier vers `.github/ISSUE_TEMPLATE/feature.md`
- `assets/templates/issue-chore.md` — à copier vers `.github/ISSUE_TEMPLATE/chore.md`
- `assets/templates/CHANGELOG.md`
- `assets/templates/release-notes.md`
