import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { POKEAPI_BASE_URL } from '../api';
import { PokemonDetailApiResponse, PokemonListApiResponse } from './pokemon';
import { PokemonApiService } from './pokemon-api';

describe('PokemonApiService', () => {
  let service: PokemonApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PokemonApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads a page, extracts ids and artwork urls, and caches repeated page calls', () => {
    const mockResponse: PokemonListApiResponse = {
      count: 1302,
      next: `${POKEAPI_BASE_URL}/pokemon?offset=20&limit=20`,
      previous: null,
      results: [
        { name: 'bulbasaur', url: `${POKEAPI_BASE_URL}/pokemon/1/` },
        { name: 'pikachu', url: `${POKEAPI_BASE_URL}/pokemon/25/` },
      ],
    };

    service.loadPage(1);
    expect(service.loading()).toBe(true);

    const req = httpMock.expectOne(`${POKEAPI_BASE_URL}/pokemon?limit=20&offset=0`);
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);

    expect(service.loading()).toBe(false);
    expect(service.error()).toBeNull();
    expect(service.totalCount()).toBe(1302);
    expect(service.currentPage()).toBe(1);
    expect(service.pokemonList()).toEqual([
      {
        id: 1,
        name: 'bulbasaur',
        url: `${POKEAPI_BASE_URL}/pokemon/1/`,
        imageUrl:
          'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/1.png',
      },
      {
        id: 25,
        name: 'pikachu',
        url: `${POKEAPI_BASE_URL}/pokemon/25/`,
        imageUrl:
          'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png',
      },
    ]);

    service.loadPage(1);
    httpMock.expectNone(`${POKEAPI_BASE_URL}/pokemon?limit=20&offset=0`);
    expect(service.pokemonList().length).toBe(2);
  });

  it('maps detail response and shares cache between id and name lookups', () => {
    const mockPikachu: PokemonDetailApiResponse = {
      id: 25,
      name: 'pikachu',
      height: 4,
      weight: 60,
      sprites: {
        front_default: 'https://example.com/pikachu-sprite.png',
        other: {
          'official-artwork': {
            front_default: 'https://example.com/pikachu-artwork.png',
          },
        },
      },
      types: [
        { slot: 2, type: { name: 'fairy', url: `${POKEAPI_BASE_URL}/type/18/` } },
        { slot: 1, type: { name: 'electric', url: `${POKEAPI_BASE_URL}/type/13/` } },
      ],
      stats: [
        { base_stat: 35, effort: 0, stat: { name: 'hp', url: `${POKEAPI_BASE_URL}/stat/1/` } },
        { base_stat: 90, effort: 2, stat: { name: 'speed', url: `${POKEAPI_BASE_URL}/stat/6/` } },
      ],
    };

    service.loadPokemonDetail('25');
    const req = httpMock.expectOne(`${POKEAPI_BASE_URL}/pokemon/25`);
    expect(req.request.method).toBe('GET');
    req.flush(mockPikachu);

    expect(service.loading()).toBe(false);
    expect(service.selectedPokemon()).toEqual({
      id: 25,
      name: 'pikachu',
      height: 4,
      weight: 60,
      imageUrl: 'https://example.com/pikachu-artwork.png',
      types: ['electric', 'fairy'],
      stats: [
        { name: 'hp', value: 35 },
        { name: 'speed', value: 90 },
      ],
    });

    service.searchPokemon('Pikachu');
    httpMock.expectNone(`${POKEAPI_BASE_URL}/pokemon/pikachu`);
    expect(service.searchResult()?.id).toBe(25);
    expect(service.loading()).toBe(false);
  });

  it('sets notFound without setting error when search returns 404', () => {
    service.searchPokemon('missingno');
    const req = httpMock.expectOne(`${POKEAPI_BASE_URL}/pokemon/missingno`);
    req.flush('Not Found', { status: 404, statusText: 'Not Found' });

    expect(service.loading()).toBe(false);
    expect(service.notFound()).toBe(true);
    expect(service.error()).toBeNull();
    expect(service.searchResult()).toBeNull();
  });

  it('sets error message and clears loading when page request fails with 500', () => {
    service.loadPage(2);
    const req = httpMock.expectOne(`${POKEAPI_BASE_URL}/pokemon?limit=20&offset=20`);
    req.flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

    expect(service.loading()).toBe(false);
    expect(service.error()).not.toBeNull();
  });
});
