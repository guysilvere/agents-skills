# <Nom du projet>

> <Tagline : une phrase — ce que fait l'app, pour qui, en quoi c'est utile>

## Contexte
<1-2 paragraphes : le problème résolu, la cible, le contexte d'usage>

## Stack
| Couche | Technologie |
|--------|-------------|
| Front | SvelteKit + TypeScript strict (PWA) |
| Back | Server routes SvelteKit (`+server.ts`) |
| Base | Turso (libSQL) + Drizzle ORM |
| Auth | [Google + email/magic link + Turnstile] |
| Paiements | Passerelle de paiement (sandbox) |
| Emails | Brevo / Mailtrap |
| Stockage | Cloudflare R2 |
| Déploiement | Coolify + Cloudflare |

## Fonctionnalités
- [x] Feature 1 (MVP)
- [ ] Feature 2 (v1)
- [ ] Feature 3 (v2)

## Démarrage
```bash
# Dev quotidien (100 % Docker / OrbStack — zéro serveur nu)
docker compose -f docker-compose.dev.yml up             # https://<projet>.test via Caddy

# Preview production (build adapter-node pour Lighthouse / validation QA)
docker compose -f docker-compose.preview.yml up --build # https://<projet>.test via Caddy
```

## Architecture
<brève description + lien vers docs/BLUEPRINT.md>

## Évolutions prévues
- v2 : ...
- v3 : ...

---
*Conçu et développé par **Agence Bulles** (agencebulles.net).*
