import { Injectable, computed, effect, signal } from '@angular/core';
import { TeamMember } from '../pokemon/pokemon';

const TEAM_STORAGE_KEY = 'pokedex-team';

function isValidTeamMember(value: unknown): value is TeamMember {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['id'] === 'number' &&
    typeof candidate['name'] === 'string' &&
    typeof candidate['imageUrl'] === 'string'
  );
}

@Injectable({
  providedIn: 'root',
})
export class TeamService {
  readonly maxTeamSize = 6;

  private readonly membersState = signal<TeamMember[]>([]);
  private readonly feedbackMessageState = signal<string | null>(null);

  readonly members = this.membersState.asReadonly();
  readonly count = computed(() => this.membersState().length);
  readonly isFull = computed(() => this.count() >= this.maxTeamSize);
  readonly feedbackMessage = this.feedbackMessageState.asReadonly();

  constructor() {
    this.restoreFromStorage();

    effect(() => {
      try {
        const json = JSON.stringify(this.membersState());
        localStorage.setItem(TEAM_STORAGE_KEY, json);
      } catch {
        // Ignore storage quota or private browsing errors.
      }
    });
  }

  isInTeam(id: number): boolean {
    return this.membersState().some((member) => member.id === id);
  }

  addMember(member: TeamMember): boolean {
    if (this.isInTeam(member.id)) {
      return false;
    }

    if (this.isFull()) {
      this.feedbackMessageState.set(
        'Your team is full (maximum 6 Pokémon). Remove one before adding another.',
      );
      return false;
    }

    this.membersState.update((list) => [...list, member]);
    this.feedbackMessageState.set(null);
    return true;
  }

  removeMember(id: number): void {
    this.membersState.update((list) => list.filter((member) => member.id !== id));
    this.feedbackMessageState.set(null);
  }

  toggleMember(member: TeamMember): void {
    if (this.isInTeam(member.id)) {
      this.removeMember(member.id);
      return;
    }
    this.addMember(member);
  }

  clearFeedback(): void {
    this.feedbackMessageState.set(null);
  }

  private restoreFromStorage(): void {
    try {
      const saved = localStorage.getItem(TEAM_STORAGE_KEY);
      if (!saved) {
        return;
      }

      const parsed: unknown = JSON.parse(saved);
      if (!Array.isArray(parsed)) {
        return;
      }

      const validMembers = parsed.filter(isValidTeamMember).slice(0, this.maxTeamSize);
      this.membersState.set(validMembers);
    } catch {
      this.membersState.set([]);
    }
  }
}
