// Copy-ready deterministic simulation harness for Vitest (zero external deps).
// Bind all randomness, timers, and fault injection to one integer seed so any
// failing schedule replays identically in milliseconds.

export interface SeededRng {
  next(): number;
  int(minInclusive: number, maxInclusive: number): number;
  chance(probability: number): boolean;
  pick<T>(items: readonly T[]): T;
}

export function createSeededRng(seed: number): SeededRng {
  let state = seed >>> 0;
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(minInclusive, maxInclusive) {
      return (
        minInclusive + Math.floor(next() * (maxInclusive - minInclusive + 1))
      );
    },
    chance(probability) {
      return next() < probability;
    },
    pick(items) {
      if (items.length === 0) {
        throw new Error('Cannot pick from an empty array');
      }
      return items[Math.floor(next() * items.length)];
    },
  };
}

interface ScheduledEvent {
  atMs: number;
  order: number;
  label: string;
  run: () => void;
}

export class VirtualClock {
  private currentMs = 0;
  private nextOrder = 0;
  private readonly queue: ScheduledEvent[] = [];

  get now(): number {
    return this.currentMs;
  }

  schedule(delayMs: number, label: string, run: () => void): void {
    const atMs = this.currentMs + Math.max(0, delayMs);
    this.queue.push({ atMs, order: this.nextOrder++, label, run });
    this.queue.sort((a, b) => a.atMs - b.atMs || a.order - b.order);
  }

  step(): string | null {
    const event = this.queue.shift();
    if (!event) return null;
    this.currentMs = event.atMs;
    event.run();
    return `[t=${this.currentMs}ms] ${event.label}`;
  }

  get pending(): number {
    return this.queue.length;
  }
}

export interface DstInvariant<TState> {
  name: string;
  check: (state: TState, nowMs: number) => boolean;
}

export interface DstFailure {
  seed: number;
  step: number;
  timeMs: number;
  invariant: string;
  trace: string[];
}

export interface DstSweepOptions<TState> {
  seeds: readonly number[];
  maxSteps?: number;
  setup: (rng: SeededRng, clock: VirtualClock) => TState;
  invariants: readonly DstInvariant<TState>[];
}

export function runDstSeed<TState>(
  seed: number,
  options: Omit<DstSweepOptions<TState>, 'seeds'>,
): DstFailure | null {
  const rng = createSeededRng(seed);
  const clock = new VirtualClock();
  const state = options.setup(rng, clock);
  const maxSteps = options.maxSteps ?? 500;
  const trace: string[] = [];

  for (let step = 0; step < maxSteps; step += 1) {
    const entry = clock.step();
    if (entry === null) break;
    trace.push(entry);

    for (const invariant of options.invariants) {
      if (!invariant.check(state, clock.now)) {
        return {
          seed,
          step: step + 1,
          timeMs: clock.now,
          invariant: invariant.name,
          trace,
        };
      }
    }
  }
  return null;
}

export function assertDstSweep<TState>(options: DstSweepOptions<TState>): void {
  for (const seed of options.seeds) {
    const failure = runDstSeed(seed, options);
    if (failure) {
      throw new Error(
        [
          `DST invariant "${failure.invariant}" failed on seed=${failure.seed} (step=${failure.step}, t=${failure.timeMs}ms).`,
          `Reproduce deterministically with seed=${failure.seed}:`,
          ...failure.trace.map((line, idx) => `  ${idx + 1}. ${line}`),
        ].join('\n'),
      );
    }
  }
}

export function seedRange(count: number, start = 0): number[] {
  return Array.from({ length: count }, (_, idx) => start + idx);
}
