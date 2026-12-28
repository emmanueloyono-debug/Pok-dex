export interface PokeApiNamedResource {
  readonly name: string;
  readonly url: string;
}

export interface PokemonListApiResponse {
  readonly count: number;
  readonly next: string | null;
  readonly previous: string | null;
  readonly results: PokeApiNamedResource[];
}

export interface PokeApiTypeSlot {
  readonly slot: number;
  readonly type: PokeApiNamedResource;
}

export interface PokeApiStatSlot {
  readonly base_stat: number;
  readonly effort: number;
  readonly stat: PokeApiNamedResource;
}

export interface PokeApiOfficialArtwork {
  readonly front_default: string | null;
  readonly front_shiny?: string | null;
}

export interface PokeApiOtherSprites {
  readonly 'official-artwork'?: PokeApiOfficialArtwork;
}

export interface PokeApiSprites {
  readonly front_default: string | null;
  readonly other?: PokeApiOtherSprites;
}

export interface PokemonDetailApiResponse {
  readonly id: number;
  readonly name: string;
  readonly height: number;
  readonly weight: number;
  readonly sprites: PokeApiSprites;
  readonly types: PokeApiTypeSlot[];
  readonly stats: PokeApiStatSlot[];
}

export interface PokemonListItem {
  id: number;
  name: string;
  url: string;
  imageUrl: string;
}

export interface PokemonStat {
  name: string;
  value: number;
}

export interface PokemonDetail {
  id: number;
  name: string;
  height: number;
  weight: number;
  imageUrl: string;
  types: string[];
  stats: PokemonStat[];
}

export interface TeamMember {
  id: number;
  name: string;
  imageUrl: string;
}
