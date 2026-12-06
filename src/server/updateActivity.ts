import type { UpdateBlocker } from '../shared/api.js';

/** The server and Electron share this gate so an update and a launch cannot start at the same time. */
export class UpdateActivity {
  private reserved = false;
  private readonly tasks = { launch: 0, setup: 0, settings: 0 };

  constructor(private readonly running: () => UpdateBlocker[]) {}

  blockers(): UpdateBlocker[] {
    const blockers = new Set(this.running());
    if (this.tasks.launch) blockers.add('launch');
    if (this.tasks.setup) blockers.add('setup');
    if (this.tasks.settings) blockers.add('settings');
    return [...blockers];
  }

  get installing(): boolean {
    return this.reserved;
  }

  reserve(): boolean {
    if (this.reserved || this.blockers().length) return false;
    this.reserved = true;
    return true;
  }

  release(): void {
    this.reserved = false;
  }

  begin(task: keyof typeof this.tasks): (() => void) | undefined {
    if (this.reserved) return undefined;
    this.tasks[task]++;
    return () => { this.tasks[task]--; };
  }
}
