import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { POKEAPI_BASE_URL } from '../api';
import {
  PokeApiNamedResource,
  PokemonDetail,
  PokemonDetailApiResponse,
  PokemonListApiResponse,
  PokemonListItem,
} from './pokemon';

interface CachedPokemonPage {
  readonly count: number;
  readonly items: PokemonListItem[];
}

const OFFICIAL_ARTWORK_BASE_URL =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';

@Injectable({
  providedIn: 'root',
})
export class PokemonApiService {
  private readonly http = inject(HttpClient);

  readonly pageSize = 20;

  private readonly pageCache = new Map<number, CachedPokemonPage>();
  private readonly detailCache = new Map<string, PokemonDetail>();

  private listSub: Subscription | null = null;
  private detailSub: Subscription | null = null;
  private searchSub: Subscription | null = null;

  private readonly pokemonListState = signal<PokemonListItem[]>([]);
  private readonly totalCountState = signal<number>(0);
  private readonly currentPageState = signal<number>(1);
  private readonly selectedPokemonState = signal<PokemonDetail | null>(null);
  private readonly searchResultState = signal<PokemonDetail | null>(null);
  private readonly loadingState = signal<boolean>(false);
  private readonly errorState = signal<string | null>(null);
  private readonly notFoundState = signal<boolean>(false);

  readonly pokemonList = this.pokemonListState.asReadonly();
  readonly totalCount = this.totalCountState.asReadonly();
  readonly currentPage = this.currentPageState.asReadonly();
  readonly selectedPokemon = this.selectedPokemonState.asReadonly();
  readonly searchResult = this.searchResultState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly notFound = this.notFoundState.asReadonly();

  loadPage(page: number): void {
    const safePage = Math.max(1, Math.floor(page));
    this.errorState.set(null);
    this.notFoundState.set(false);

    const cached = this.pageCache.get(safePage);
    if (cached) {
      this.currentPageState.set(safePage);
      this.totalCountState.set(cached.count);
      this.pokemonListState.set(cached.items);
      this.loadingState.set(false);
      return;
    }

    this.listSub?.unsubscribe();
    this.loadingState.set(true);

    const offset = (safePage - 1) * this.pageSize;
    const url = `${POKEAPI_BASE_URL}/pokemon?limit=${this.pageSize}&offset=${offset}`;

    this.listSub = this.http.get<PokemonListApiResponse>(url).subscribe({
      next: (response: PokemonListApiResponse): void => {
        const items = response.results.map((item: PokeApiNamedResource) =>
          this.mapListItem(item),
        );
        this.pageCache.set(safePage, { count: response.count, items });
        this.currentPageState.set(safePage);
        this.totalCountState.set(response.count);
        this.pokemonListState.set(items);
        this.loadingState.set(false);
      },
      error: (): void => {
        this.loadingState.set(false);
        this.errorState.set(
          'Unable to load Pokémon list. Please check your connection and try again.',
        );
      },
    });
  }

  loadPokemonDetail(nameOrId: string): void {
    const key = nameOrId.trim().toLowerCase();
    if (!key) {
      this.selectedPokemonState.set(null);
      this.notFoundState.set(true);
      this.errorState.set(null);
      this.loadingState.set(false);
      return;
    }

    this.errorState.set(null);
    this.notFoundState.set(false);

    const cached = this.detailCache.get(key);
    if (cached) {
      this.selectedPokemonState.set(cached);
      this.loadingState.set(false);
      return;
    }

    this.detailSub?.unsubscribe();
    this.loadingState.set(true);
    this.selectedPokemonState.set(null);

    const url = `${POKEAPI_BASE_URL}/pokemon/${encodeURIComponent(key)}`;

    this.detailSub = this.http.get<PokemonDetailApiResponse>(url).subscribe({
      next: (response: PokemonDetailApiResponse): void => {
        const detail = this.mapPokemonDetail(response);
        this.cacheDetail(detail);
        this.selectedPokemonState.set(detail);
        this.loadingState.set(false);
      },
      error: (err: unknown): void => {
        this.loadingState.set(false);
        if (err instanceof HttpErrorResponse && err.status === 404) {
          this.notFoundState.set(true);
          return;
        }
        this.errorState.set('Unable to load Pokémon details. Please try again.');
      },
    });
  }

  searchPokemon(query: string): void {
    const key = query.trim().toLowerCase();
    if (!key) {
      this.clearSearch();
      return;
    }

    this.errorState.set(null);
    this.notFoundState.set(false);

    const cached = this.detailCache.get(key);
    if (cached) {
      this.searchResultState.set(cached);
      this.loadingState.set(false);
      return;
    }

    this.searchSub?.unsubscribe();
    this.loadingState.set(true);
    this.searchResultState.set(null);

    const url = `${POKEAPI_BASE_URL}/pokemon/${encodeURIComponent(key)}`;

    this.searchSub = this.http.get<PokemonDetailApiResponse>(url).subscribe({
      next: (response: PokemonDetailApiResponse): void => {
        const detail = this.mapPokemonDetail(response);
        this.cacheDetail(detail);
        this.searchResultState.set(detail);
        this.loadingState.set(false);
      },
      error: (err: unknown): void => {
        this.loadingState.set(false);
        if (err instanceof HttpErrorResponse && err.status === 404) {
          this.notFoundState.set(true);
          return;
        }
        this.errorState.set('Unable to search Pokémon right now. Please try again.');
      },
    });
  }

  clearSearch(): void {
    this.searchSub?.unsubscribe();
    this.searchSub = null;
    this.searchResultState.set(null);
    this.notFoundState.set(false);
    this.errorState.set(null);
    this.loadingState.set(false);
  }

  private mapListItem(resource: PokeApiNamedResource): PokemonListItem {
    const id = this.extractIdFromUrl(resource.url);
    return {
      id,
      name: resource.name,
      url: resource.url,
      imageUrl: this.buildArtworkUrl(id),
    };
  }

  private mapPokemonDetail(raw: PokemonDetailApiResponse): PokemonDetail {
    const imageUrl =
      raw.sprites.other?.['official-artwork']?.front_default ??
      raw.sprites.front_default ??
      this.buildArtworkUrl(raw.id);

    const types = [...raw.types]
      .sort((a, b) => a.slot - b.slot)
      .map((entry) => entry.type.name);

    const stats = raw.stats.map((entry) => ({
      name: entry.stat.name,
      value: entry.base_stat,
    }));

    return {
      id: raw.id,
      name: raw.name,
      height: raw.height,
      weight: raw.weight,
      imageUrl,
      types,
      stats,
    };
  }

  private cacheDetail(detail: PokemonDetail): void {
    this.detailCache.set(String(detail.id), detail);
    this.detailCache.set(detail.name.toLowerCase(), detail);
  }

  private extractIdFromUrl(url: string): number {
    const match = /\/(\d+)\/?$/.exec(url);
    return match ? Number(match[1]) : 0;
  }

  private buildArtworkUrl(id: number): string {
    return `${OFFICIAL_ARTWORK_BASE_URL}/${id}.png`;
  }
}
