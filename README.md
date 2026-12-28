# Pokédex & Team

End-of-semester TypeScript & Angular project (Topic 3: Pokédex and team).

## Live Application

- **Deployed URL:** _TBD (Vercel)_

## Data Source

- [PokéAPI](https://pokeapi.co/) (`https://pokeapi.co/api/v2`)

## Installation & Local Development

```bash
npm install
ng serve
```

Then open `http://localhost:4200/`.

## Production Build

```bash
ng build
```

Build output is written to `dist/pokedex/browser/`.

## Team Tasks

| Member | Role | Responsibilities |
| :--- | :--- | :--- |
| Oyono Emmanuel | Member A: Data & Services | Project setup, `api.ts`, strict response interfaces (`pokemon.ts`), `pokemon-api.ts` (HTTP, transformation, in-memory cache, loading/error signals), `team.ts` (`localStorage` + signals) |
| Joanna | Member B: Navigation & Pages | `app.routes.ts`, catalog page (`pokemon-list` with pagination & `?q=` search), detail page (`pokemon-detail` with `:id` via `input()`), `team-page` |
| Isis | Member C: Interface, Quality & Deployment | `shared/` components (`loading`, `error-message`, `not-found`), `pokemon-card`, app shell & responsive CSS, `vercel.json`, Vercel deployment & PR reviews |
