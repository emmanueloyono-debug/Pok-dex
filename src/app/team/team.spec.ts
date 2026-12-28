import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TeamMember } from '../pokemon/pokemon';
import { TeamService } from './team';

function makeMember(id: number): TeamMember {
  return {
    id,
    name: `pokemon-${id}`,
    imageUrl: `https://example.com/${id}.png`,
  };
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();

  return {
    get length(): number {
      return store.size;
    },
    clear(): void {
      store.clear();
    },
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    key(index: number): string | null {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string): void {
      store.delete(key);
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
  };
}

describe('TeamService', () => {
  let memoryStorage: Storage;

  beforeEach(() => {
    memoryStorage = createMemoryStorage();
    vi.stubGlobal('localStorage', memoryStorage);
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('adds, checks, toggles, and removes team members while updating count', () => {
    const service = TestBed.inject(TeamService);
    const pikachu = makeMember(25);

    expect(service.count()).toBe(0);
    expect(service.isInTeam(25)).toBe(false);

    expect(service.addMember(pikachu)).toBe(true);
    expect(service.count()).toBe(1);
    expect(service.isInTeam(25)).toBe(true);

    // Adding duplicate returns false and keeps count at 1
    expect(service.addMember(pikachu)).toBe(false);
    expect(service.count()).toBe(1);

    // Toggle removes existing member
    service.toggleMember(pikachu);
    expect(service.count()).toBe(0);
    expect(service.isInTeam(25)).toBe(false);

    // Toggle adds missing member
    service.toggleMember(pikachu);
    expect(service.count()).toBe(1);

    service.removeMember(25);
    expect(service.count()).toBe(0);
  });

  it('enforces the 6-Pokemon team limit and manages feedbackMessage', () => {
    const service = TestBed.inject(TeamService);

    for (let id = 1; id <= 6; id++) {
      expect(service.addMember(makeMember(id))).toBe(true);
    }

    expect(service.count()).toBe(6);
    expect(service.isFull()).toBe(true);
    expect(service.feedbackMessage()).toBeNull();

    // 7th member is rejected with feedback
    expect(service.addMember(makeMember(7))).toBe(false);
    expect(service.count()).toBe(6);
    expect(service.feedbackMessage()).not.toBeNull();

    service.clearFeedback();
    expect(service.feedbackMessage()).toBeNull();

    // Removing one frees a slot
    service.removeMember(1);
    expect(service.isFull()).toBe(false);
    expect(service.addMember(makeMember(7))).toBe(true);
    expect(service.count()).toBe(6);
  });

  it('persists team changes to localStorage and restores them on reload', () => {
    const first = TestBed.inject(TeamService);
    const charizard = makeMember(6);
    first.addMember(charizard);
    TestBed.tick();

    const stored = memoryStorage.getItem('pokedex-team');
    expect(stored).not.toBeNull();
    expect(JSON.parse(stored ?? '[]')).toEqual([charizard]);

    // Reset TestBed to simulate reloading the app with a fresh service instance
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const reloaded = TestBed.inject(TeamService);
    expect(reloaded.members()).toEqual([charizard]);
    expect(reloaded.count()).toBe(1);
  });

  it('ignores corrupted localStorage JSON gracefully', () => {
    memoryStorage.setItem('pokedex-team', '{not valid json');
    const service = TestBed.inject(TeamService);

    expect(service.members()).toEqual([]);
    expect(service.count()).toBe(0);
  });
});
