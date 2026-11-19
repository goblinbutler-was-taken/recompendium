import fs from 'node:fs/promises';
import path from 'node:path';
import type { PlayStats } from '../shared/api.js';

interface Session {
  start: string;
  end: string;
  seconds: number;
}

interface GameState {
  lastPlayed?: string;
  totalSeconds: number;
  sessions: Session[];
  /** Starred in the library ("Favorites", and always in "My games"). */
  favorite?: boolean;
}

interface StateFile {
  games: Record<string, GameState>;
}

const MAX_SESSIONS = 100;

/** Launcher-owned runtime data (play time etc.), kept out of the hand-edited games.json. */
export class StateStore {
  private data: StateFile = { games: {} };
  private writing: Promise<void> = Promise.resolve();

  constructor(private readonly file: string) {}

  async load(): Promise<void> {
    try {
      this.data = JSON.parse(await fs.readFile(this.file, 'utf8')) as StateFile;
      this.data.games ??= {};
    } catch {
      this.data = { games: {} };
    }
  }

  stats(slug: string): PlayStats {
    const g = this.data.games[slug];
    return { lastPlayed: g?.lastPlayed, totalSeconds: g?.totalSeconds ?? 0, sessions: g?.sessions.length ?? 0 };
  }

  isFavorite(slug: string): boolean {
    return !!this.data.games[slug]?.favorite;
  }

  setFavorite(slug: string, favorite: boolean): Promise<void> {
    const g = (this.data.games[slug] ??= { totalSeconds: 0, sessions: [] });
    if (favorite) g.favorite = true;
    else delete g.favorite;
    return this.save();
  }

  markStarted(slug: string, at: Date): Promise<void> {
    const g = (this.data.games[slug] ??= { totalSeconds: 0, sessions: [] });
    g.lastPlayed = at.toISOString();
    return this.save();
  }

  recordSession(slug: string, start: Date, end: Date): Promise<void> {
    const g = (this.data.games[slug] ??= { totalSeconds: 0, sessions: [] });
    const seconds = Math.max(0, Math.round((end.getTime() - start.getTime()) / 1000));
    g.totalSeconds += seconds;
    g.sessions.push({ start: start.toISOString(), end: end.toISOString(), seconds });
    if (g.sessions.length > MAX_SESSIONS) g.sessions.splice(0, g.sessions.length - MAX_SESSIONS);
    return this.save();
  }

  private save(): Promise<void> {
    const snapshot = JSON.stringify(this.data, null, 2);
    this.writing = this.writing.then(async () => {
      await fs.mkdir(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.tmp`;
      await fs.writeFile(tmp, snapshot, 'utf8');
      await fs.rename(tmp, this.file);
    });
    return this.writing;
  }
}
