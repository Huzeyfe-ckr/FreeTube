# FreeTube

Une plateforme de partage vidéo complète : on envoie un fichier, il est converti en plusieurs qualités, puis lu en streaming adaptatif, commenté, aimé et partagé.

![Page de lecture, avec chapitres et aperçu au survol](docs/lecture.jpg)

| Accueil                             | Studio                                                          |
| ----------------------------------- | --------------------------------------------------------------- |
| ![Page d'accueil](docs/accueil.jpg) | ![Studio créateur, avec le graphique des vues](docs/studio.jpg) |

## Ce qu'on peut faire

- **Publier** : envoi par glisser-déposer, avec pause et reprise après une coupure. Le traitement s'affiche en direct.
- **Regarder** : lecteur maison avec qualité automatique ou manuelle, vitesse, chapitres, aperçu au survol, mode cinéma, image dans l'image, raccourcis clavier et reprise là où on s'était arrêté.
- **Échanger** : commentaires et réponses, j'aime, abonnements, notifications en temps réel.
- **S'organiser** : playlists, « à regarder plus tard » en deux clics depuis une carte, historique classé par jour.
- **Trouver** : recherche qui tolère les accents et les fautes de frappe, tendances, suggestions.
- **Gérer sa chaîne** : statistiques, miniatures, visibilité publique, non répertoriée ou privée.

L'interface reprend les repères habituels d'un site de vidéo (menu repliable, grille dense, barre d'onglets sur téléphone), avec une palette pastel, un thème clair et un thème sombre.

## Lancer le projet

Il faut [Node.js 22 ou plus](https://nodejs.org), [pnpm](https://pnpm.io) et [Docker](https://www.docker.com).

```bash
pnpm install
```

```bash
pnpm start
```

```bash
pnpm seed
```

`pnpm start` lance Supabase, crée `.env` avec ses clés, puis construit et démarre l'application. `pnpm seed` ajoute neuf vidéos de démonstration, ce qui prend quelques minutes. L'application est alors sur <http://localhost:3000>.

Pour te connecter : `demo@freetube.test`, avec le mot de passe `SEED_PASSWORD` de ton `.env`.

| Commande        | Effet                                                          |
| --------------- | -------------------------------------------------------------- |
| `pnpm dev`      | Site en mode développement (d'abord `docker compose stop web`) |
| `pnpm logs`     | Journaux du site et du worker                                  |
| `pnpm stop`     | Tout arrêter, en gardant les données                           |
| `pnpm db:reset` | Recréer une base vide. **Efface les comptes et les vidéos.**   |

Studio Supabase : <http://localhost:54323>. E-mails envoyés en local : <http://localhost:54324>.

### Sans connexion Internet

En local, le site, la base et les vidéos sont sur ta machine, et les pages n'appellent aucune adresse extérieure. Une fois l'installation faite, ces deux commandes suffisent pour redémarrer :

```bash
pnpm exec supabase start
```

```bash
docker compose up -d
```

Évite `pnpm start` hors ligne : il reconstruit l'application, ce qui peut demander une connexion.

### Où sont les vidéos

Dans le volume Docker `supabase_storage_freetube`. L'original est effacé après la conversion, et seules les versions converties sont gardées : environ 4,4 Go par heure pour une source en 1080p, 2,3 Go en 720p. Supprimer une vidéo dans le Studio efface ses fichiers. `pnpm db:reset`, lui, vide la base sans effacer les fichiers.

## Architecture

```mermaid
flowchart LR
  N[Navigateur] -->|pages, playlists HLS| W[Next.js]
  N -->|envoi TUS, segments signés| S[(Supabase Storage)]
  N -->|requêtes soumises à la RLS, temps réel| P[(Postgres)]
  W --> P
  P -->|file de jobs| T[Worker ffmpeg]
  T -->|lit l'original, écrit le HLS| S
  T -->|progression, résultat| P
```

| Dossier           | Rôle                                          |
| ----------------- | --------------------------------------------- |
| `apps/web`        | Site Next.js 16, React 19, Tailwind 4         |
| `apps/worker`     | Conversion vidéo : Node.js et ffmpeg          |
| `packages/shared` | Schémas de validation et types communs        |
| `supabase`        | Migrations SQL, règles d'accès et leurs tests |

### Le trajet d'une vidéo

1. Le navigateur envoie le fichier directement à Supabase Storage, par morceaux de 6 Mo. Le serveur web ne voit jamais passer les octets.
2. `finalize_upload()` vérifie que le fichier est arrivé et ajoute un job à la file.
3. Un worker prend le job, analyse la vidéo et crée de 1 à 5 qualités, sans jamais agrandir l'image d'origine. Il produit aussi les miniatures et les images d'aperçu.
4. La base passe la vidéo à « prête » et prévient les abonnés.
5. À la lecture, `/api/stream` vérifie le droit d'accès, puis renvoie une playlist dont chaque segment porte une adresse signée, valable 6 heures.

## Choix techniques

**Une file de jobs dans Postgres, sans Redis.** `FOR UPDATE SKIP LOCKED` permet à plusieurs workers de se partager le travail sans se gêner. Un job dont le worker s'arrête est repris par un autre à l'expiration de son bail. À cette échelle, un service de plus à exploiter n'apporterait rien. Pour convertir plus vite : `docker compose up -d --scale worker=3`.

**La sécurité dans la base.** Les règles RLS et les droits par colonne s'appliquent quel que soit le chemin emprunté, même si le code web contient une erreur. Les compteurs, le statut et le nombre de vues ne sont pas modifiables par un utilisateur.

**Une vidéo non répertoriée ne se liste jamais.** Elle n'apparaît dans aucune requête sur les tables. Seule une fonction qui demande son identifiant exact peut la lire.

**Des vues difficiles à gonfler.** Elles sont comptées par le serveur, une fois par spectateur et par tranche de 6 heures. Les visiteurs anonymes sont reconnus par une empreinte salée, jamais par leur adresse IP en clair.

## Tests

```bash
pnpm check
```

```bash
pnpm test:db
```

```bash
pnpm test:e2e
```

- `pnpm check` : format, lint, types et tests unitaires.
- `pnpm test:db` : 64 tests SQL sur les règles d'accès et la file de jobs.
- `pnpm test:e2e` : 26 tests dans Chrome, application lancée et contenu de démo présent. Ils couvrent le trajet complet d'une vidéo, la reprise d'envoi, un fichier corrompu, la réinitialisation du mot de passe, le menu et la recherche mobile, et l'accessibilité (axe, WCAG 2 A et AA).

La [CI](.github/workflows/ci.yml) rejoue l'ensemble depuis une base vide.

## Limites connues

- L'offre gratuite de Supabase Cloud limite chaque fichier à 50 Mo et le stockage à 1 Go, contre 2 Go par fichier ici en local. Il faut alors réduire `NEXT_PUBLIC_MAX_UPLOAD_MB` ou changer d'offre.
- La conversion utilise le processeur. Une vidéo longue en 1080p prend du temps sur une petite machine.
- Une adresse de segment signée reste valable jusqu'à 6 heures, même si la vidéo devient privée entre-temps.
- Il n'y a pas d'outil de modération ni de signalement : à ajouter avant toute ouverture au public.

Les vidéos de démonstration sont générées par ffmpeg. Leurs vues, commentaires et abonnés sont fictifs.
