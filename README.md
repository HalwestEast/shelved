<p align="center">
  <a href="https://shelv-ed.vercel.app">
    <img src="docs/images/banner.png" alt="Shelved. Every list deserves a shelf." width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://shelv-ed.vercel.app"><img src="https://img.shields.io/badge/live-shelv--ed.vercel.app-f5a200?style=flat-square&labelColor=171200" alt="Live site: shelv-ed.vercel.app" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-f5a200?style=flat-square&labelColor=171200" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-f5a200?style=flat-square&labelColor=171200" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5-f5a200?style=flat-square&labelColor=171200" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Postgres-Neon-f5a200?style=flat-square&labelColor=171200" alt="Postgres on Neon" />
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#tech-stack">Tech stack</a> ·
  <a href="#caching">Caching</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#deployment">Deployment</a>
</p>

**Shelved is a place to make book lists and share them.** Pick your books, put them in order, and send one link. Whoever opens it finds your list standing on a shelf, with real covers and spines to pull out and browse. They don't need an account.

<p align="center">
  <img src="docs/images/home.webp" alt="The homepage: a slowly turning wheel of book covers around the headline" width="100%" />
</p>

## Features

### A shelf you can browse

Every list opens as a bookshelf. The spines take their colours from the covers, and each book slides out and turns to face you. Sound is optional: it is made in the browser, so there are no audio files to load.

<img src="docs/images/shelf.webp" alt="A list as a bookshelf, with one book pulled out" width="100%" />

### Three views, one link

Switch between the shelf, a grid of covers and a plain list, and watch the books fly to their new places. The view is part of the address (`?view=grid`), so a shared link opens the way you left it.

|                           Grid                            |                               List                               |
| :-------------------------------------------------------: | :--------------------------------------------------------------: |
| ![A list as a grid of covers](docs/images/view-grid.webp) | ![The same list as rows with titles](docs/images/view-list.webp) |

### Build a list in minutes

Search by title or author and add books with <kbd>Enter</kbd>. Reorder them by dragging or with the arrow keys, sort by title, author or year, and number them if it's a ranking. A list holds up to 500 books, and can be on your profile or only for people with the link.

<img src="docs/images/create.webp" alt="Making a new list, with search results for Dune" width="100%" />

### Made for sharing

Each list gets its own preview picture, drawn from its first covers, so the link looks good in chat apps and on social media. Copy the link, send it with an app, or save the picture.

The name of the list is in its link too, such as `/lists/goodreads-best-books-ever-3b6d19f8e2a5704c`, so people see what they are about to open. Only the id at the end counts: old links keep working after a list gets another name.

|                     Share a list                      |                    What goes with the link                    |
| :---------------------------------------------------: | :-----------------------------------------------------------: |
| ![The share window of a list](docs/images/share.webp) | ![The preview picture of a list](docs/images/share-card.webp) |

### Lists worth exploring

The Explore page has hand-picked lists from The New York Times, Goodreads, Lit Hub, the Modern Library and more. Open any book for its description, length and genres.

|                          Explore                           |                      Book details                       |
| :--------------------------------------------------------: | :-----------------------------------------------------: |
| ![The lists on the Explore page](docs/images/explore.webp) | ![The details of a book](docs/images/book-details.webp) |

### At home on a phone

<p align="center">
  <img src="docs/images/phones.webp" alt="The homepage, a shelf and a grid on a phone" width="820" />
</p>

**And the details:** loading placeholders have the size of the real content, so pages barely move. Lists can be made and ordered with only the keyboard, and animations calm down for people who prefer less motion.

## Tech stack

| Tool                                                                                                                                               | How Shelved uses it                                                                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Next.js 16](https://nextjs.org) (App Router)                                                                                                      | Cache Components keep public pages ready to send. Server Actions save every change. Route handlers answer searches and draw the preview pictures.         |
| [React 19](https://react.dev)                                                                                                                      | Server Components load the data, so the browser only gets the code it needs for what moves.                                                               |
| [TypeScript](https://www.typescriptlang.org)                                                                                                       | Everywhere. The database, the server and the browser share the same types for books and lists.                                                            |
| [Tailwind CSS 4](https://tailwindcss.com)                                                                                                          | All styling, with a small set of design tokens in [`app/globals.css`](app/globals.css).                                                                   |
| [Neon Postgres](https://neon.com)                                                                                                                  | Stores profiles and lists. The serverless driver sends each query over HTTP, which suits short-lived functions.                                           |
| [Neon Auth](https://neon.com/docs/auth)                                                                                                            | Accounts and sessions, in the same database as the lists.                                                                                                 |
| [Three.js](https://threejs.org) + [React Three Fiber](https://r3f.docs.pmnd.rs)                                                                    | The wheel of 3D books on the homepage, with a custom shader for light and blur. Phones get a lighter row of covers and never download it.                 |
| [GSAP](https://gsap.com)                                                                                                                           | Moves the books between the shelf, the grid and the list, and fades the light on covers.                                                                  |
| [Motion](https://motion.dev)                                                                                                                       | The bookshelf: pulling out, turning and making room.                                                                                                      |
| [Lenis](https://lenis.dev)                                                                                                                         | Smooth scrolling, also for turning the wheel.                                                                                                             |
| WebGL and Web Audio                                                                                                                                | The light that follows the mouse over a cover, and the sounds of the shelf.                                                                               |
| [sharp](https://sharp.pixelplumbing.com) + `next/og`                                                                                               | Draw the preview picture of each list and profile.                                                                                                        |
| [Hardcover](https://hardcover.app), [Google Books](https://developers.google.com/books) and [Open Library](https://openlibrary.org/developers/api) | Search, covers and details. When Hardcover misses something, such as a description or the number of pages, Google Books and then Open Library fill it in. |
| [Vercel](https://vercel.com)                                                                                                                       | Hosting, image optimization and the CDN.                                                                                                                  |

### How it fits together

```mermaid
flowchart LR
  Visitor([Visitor]) --> CDN[CDN<br/>ready-made pages]
  CDN -- "not there yet" --> App[Next.js on Vercel]
  App --> Cache[(Shared cache)]
  Cache -- "not there yet" --> DB[(Neon Postgres)]
  Cache -- "not there yet" --> Books[Hardcover<br/>Google Books<br/>Open Library]
  App -- "log in" --> Auth[Neon Auth]
  App -. "a change clears its tags" .-> Cache
```

## Caching

Most visits never reach the database. There are four layers, and each one only asks the next when it has no answer itself.

| Layer                              | What it keeps                                                                                 | For how long                                                   |
| ---------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Browser                            | Book facts and searches, pages already visited, code and fonts                                | From 5 minutes to a year                                       |
| CDN                                | The homepage, the Explore page, every list and every public profile, pictures and API answers | Pages until something changes, the rest for up to a year       |
| Shared cache (`use cache: remote`) | Answers from the database and the book services                                               | Until something changes, checked again after an hour to a week |
| Database                           | Everything                                                                                    |                                                                |

- **Changes show straight away.** Every answer has tags such as `list:<id>`. Saving a list clears its tags, and with them each page that showed it. The tags are in [`lib/cache-tags.ts`](lib/cache-tags.ts), the durations in [`lib/cache-headers.ts`](lib/cache-headers.ts).
- **Public pages are the same for everyone.** The browser adds what depends on the visitor, such as the view and the owner's Edit link. That only decides what is shown: the server checks the session again before it opens or changes anything.
- **It can't break silently.** The homepage and the Explore page export `ensureStatic`, so the build fails if one of them starts to need the server at every visit.

## Getting started

You need [Node.js](https://nodejs.org) 20.9 or newer, a free [Neon](https://neon.com) account, and keys for [Hardcover](https://hardcover.app/account/api) and [Google Books](https://developers.google.com/books/docs/v1/using#APIKey).

```bash
# 1. Get the code
git clone https://github.com/HalwestEast/shelved.git
cd shelved
npm install

# 2. Choose or create a Neon project, turn on Postgres and Neon Auth,
#    and write their settings to .env.local
npm install --global neon@latest
neon link
neon deploy

# 3. Add the other keys to .env.local (see the table below), then create the
#    tables and add the first lists
npm run db:setup

# 4. Start the site at http://localhost:3000
npm run dev
```

### Environment variables

| Name                      | What it is for               | Where it comes from                                                       |
| ------------------------- | ---------------------------- | ------------------------------------------------------------------------- |
| `DATABASE_URL`            | Queries from the site        | `neon deploy`                                                             |
| `DATABASE_URL_UNPOOLED`   | Creating and changing tables | `neon deploy`                                                             |
| `NEON_AUTH_BASE_URL`      | The address of Neon Auth     | `neon deploy`                                                             |
| `NEON_AUTH_COOKIE_SECRET` | Signs the session cookie     | Your own random text of at least 32 characters: `openssl rand -base64 32` |
| `HARDCOVER_API_TOKEN`     | Searching books              | Your Hardcover account                                                    |
| `GOOGLE_BOOKS_API_KEY`    | The second source of books   | Google Cloud Console                                                      |

Git ignores `.env.local`. Never commit these values.

### Scripts

| Command            | What it does                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `npm run dev`      | Starts the site for development                                                            |
| `npm run build`    | Builds it for production. This reads the published lists, so it needs the database.        |
| `npm start`        | Runs that build                                                                            |
| `npm run lint`     | Checks the code with ESLint                                                                |
| `npm run db:setup` | Runs new migrations and adds missing lists from `db/published-lists.json`. Safe to repeat. |

### Project structure

```text
app/           Pages, Server Actions and route handlers
components/    The interface
  motion/      The bookshelf
db/            Migrations, and the lists on the Explore page
docs/images/   The pictures in this file
lib/           Data, caching, accounts, shaders and sounds
  hooks/       React hooks
neon.ts        Which Neon services the project uses
proxy.ts       Sends visitors without an account to the login page
```

## Deployment

1. Import the repository in Vercel and add the environment variables above. Use another `NEON_AUTH_COOKIE_SECRET` than on your computer.
2. Tell Neon Auth the address of your site, or it refuses every login there:

   ```bash
   neon neon-auth domain add https://<your-address>
   ```

3. Links to pictures need the full address of the site. Vercel fills in `VERCEL_PROJECT_PRODUCTION_URL` by itself. On another host, set it to your domain, without `https://`.

**Publishing lists.** An admin gets a "Put on the lists page" button on their own lists. To make someone an admin:

```bash
neon neon-auth user set-role <user-id> --roles admin
```

They have to log in again afterwards.

## Good to know

- There is no password reset yet, and email addresses aren't verified.
- Preview pictures of lists with a Kurdish, Arabic or Hebrew name show the covers without text, because the drawing library puts those letters in the wrong order. The name still goes along as the title of the link.

## Credits

- Book data and covers come from [Hardcover](https://hardcover.app) and [Google Books](https://books.google.com), and some details from [Open Library](https://openlibrary.org). Covers belong to their publishers.
- The bookshelf is based on a component from [beUI](https://beui.dev/components/motion/bookshelf).
- The logo uses Boska and the headline Sentient, both from [Fontshare](https://www.fontshare.com). Their licence doesn't allow passing on the font files. The rest is set in [Geist](https://vercel.com/font).
- The lists on the Explore page belong to the publications they come from, and each one links to its source.
