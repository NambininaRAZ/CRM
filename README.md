# CRM Next.js – Guide d’installation et d’utilisation

Ce projet est un CRM construit avec Next.js (App Router), Prisma (SQLite) et NextAuth (Credentials). Il permet de gérer utilisateurs, contacts, tags et activités.

## Prérequis
- Node.js >= 18.17 (recommandé: LTS)
- npm (ou pnpm/yarn)

## Clonage et installation
1. Cloner le dépôt:
   ```bash
   git clone <URL_DE_VOTRE_REPO>
   cd crm
   ```
2. Installer les dépendances:
   ```bash
   npm install
   ```

## Configuration de l’environnement
Créer un fichier `.env.local` à la racine `crm/` avec:
```bash
NEXTAUTH_SECRET=<une_valeur_secrète_aléatoire>
# En prod, ajoutez aussi:
# NEXTAUTH_URL=https://votre-domaine.com
```
Générer un secret (Windows/Unix):
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Base de données (Prisma / SQLite)
- Le projet utilise SQLite: `prisma/dev.db`.
- Appliquer les migrations et générer le client:
  ```bash
  npx prisma migrate dev
  npx prisma generate
  ```
- (Optionnel) Définir des données initiales:
  ```bash
  node scripts/seed.js
  ```
Cela crée:
- Admin: `admin@example.com` / `admin123`
- Utilisateur: `user@example.com` / `user123`

## Lancer en développement
```bash
npm run dev
```
Ouvrir `http://localhost:3000`.

## Connexion
- Page de connexion: `/login`
- Auth par identifiants (email + mot de passe) via NextAuth Credentials.
- Utilisez les comptes seed ou inscrivez-vous via `/register`.

## Construction et production
- Construire:
  ```bash
  npm run build
  ```
- Démarrer en production:
  ```bash
  npm run start
  ```
Assurez-vous de définir `NEXTAUTH_SECRET` (et `NEXTAUTH_URL` en prod).

## Scripts utiles
- `npm run dev`: serveur de dev
- `npm run build`: build production
- `npm run start`: server production
- `npm run lint`: lint

## Structure du projet
- `app/`: pages et API (App Router)
- `app/api/auth/[...nextauth]/route.js`: configuration NextAuth (Credentials)
- `lib/prisma.js`: client Prisma
- `prisma/schema.prisma`: schéma et datasource (SQLite)
- `scripts/seed.js`: script d’initialisation

## Dépannage
- Chargement bloqué sur une page dynamique: sur les composants client, utilisez `useParams()` plutôt que `params` (promise) pour récupérer l’`id`.
- Erreurs Prisma: exécutez `npx prisma generate` puis `npx prisma migrate dev`. Pour repartir propre: `npx prisma migrate reset`.
- Auth invalide: vérifiez `NEXTAUTH_SECRET`. En prod, ajoutez `NEXTAUTH_URL`.

## Fonctionnalités clés
- Authentification par identifiants (NextAuth Credentials) et rôles (`SUPER_ADMIN`, `USER`, etc.).
- Gestion des contacts: création, modification, suppression, tags, pagination.
- Gestion des activités: création depuis la fiche contact, édition, complétion, filtres par type/statut/date.
- Tableau de bord: métriques et graphique des activités par jour.
- Stockage local en SQLite via Prisma (simple à démarrer, portable).
- Messages de succès cohérents après les actions (création/modification contact, création activité).

## Utilisation du CRM (pas à pas)
- Connexion:
  - Aller sur `http://localhost:3000/login`.
  - Utiliser les comptes seed (`admin@example.com`/`admin123` ou `user@example.com`/`user123`) ou créer un compte via `/register`.
- Créer un contact:
  - Accéder à `Contacts` (`/contacts`).
  - Cliquer sur “Nouveau contact”, remplir les champs, enregistrer.
  - Un message de succès s’affiche sur la liste: “Contact créé avec succès!”.
- Modifier un contact:
  - Depuis la liste, ouvrir un contact, cliquer “Modifier”.
  - Boutons “Annuler” (retourne à la liste) et “Enregistrer les modifications”.
  - Après sauvegarde, redirection vers `/contacts?updated=1` et message: “Contact modifié avec succès!”.
- Créer une activité pour un contact:
  - Sur la page d’un contact (`/contacts/[id]`), cliquer “Nouvelle activité”.
  - Remplir le formulaire (titre, type: `CALL/EMAIL/MEETING`, date, notes), valider.
  - Retour automatique sur la fiche contact avec le message “Activité créée avec succès!”.
- Gérer les activités:
  - Page `Activités` (`/activities`) pour lister et filtrer.
  - Éditer une activité (`/activities/[id]/edit`) ou marquer terminée (`/activities/[id]/complete`).
- Tags:
  - Assigner/retirer des tags aux contacts depuis leur fiche (utile pour filtrer).
- Tableau de bord:
  - `Dashboard` (`/dashboard`) pour voir les statistiques d’activités et leur répartition.

## Endpoints API (aperçu)
- Auth: `POST /api/auth/register`, `POST /api/auth/[...nextauth]` (NextAuth Credentials).
- Contacts: `GET/POST /api/contacts`, `GET/PUT/DELETE /api/contacts/[id]`.
- Activités: `GET/POST /api/activities`, `GET/PUT/DELETE/PATCH /api/activities/[id]`.

## Bonnes pratiques & remarques
- Sur les composants client, les paramètres dynamiques doivent être lus avec `useParams()` (pas via `params`).
- Pour les migrations, exécuter systématiquement: `npx prisma generate` puis `npx prisma migrate dev`.
- En production, définir `NEXTAUTH_URL` et garder `NEXTAUTH_SECRET` secret.
