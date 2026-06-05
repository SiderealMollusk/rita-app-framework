import { ClockPort } from '../ports/ClockPort';
import {
    AdvanceTimeOptions,
    RunUntilIdleOptions,
    ScheduledTaskCallback,
    ScheduledTaskSnapshot,
    ScheduleTaskOptions,
    SchedulerPort,
    ScheduledTaskStatus,
    TimerHandle
} from '../ports/SchedulerPort';

interface ScheduledTaskRecord {
    id: string;
    callback: ScheduledTaskCallback;
    scheduledAtMs: number;
    dueTimeMs: number;
    delayMs: number;
    priority: number;
    sequence: number;
    status: ScheduledTaskStatus;
    name?: string;
    owner?: string;
    metadata?: Record<string, unknown>;
}

class SimulatedTimerHandle implements TimerHandle {
    constructor(
        public id: string,
        private clock: SimulatedClock
    ) { }

    public cancel(): boolean {
        return this.clock.cancelScheduledTask(this.id);
    }

    public snapshot(): ScheduledTaskSnapshot {
        return this.clock.getScheduledTaskSnapshot(this.id);
    }
}

/**
 * A clock implementation for deterministic simulations.
 */
export class SimulatedClock implements ClockPort, SchedulerPort {
    private currentTimeMs: number;
    private queue: ScheduledTaskRecord[] = [];
    private tasksById = new Map<string, ScheduledTaskRecord>();
    private nextSequence = 1;

    constructor(initialTimeMs: number = 0) {
        this.currentTimeMs = initialTimeMs;
    }

    private sortQueue(): void {
        this.queue.sort((a, b) => {
            if (a.dueTimeMs !== b.dueTimeMs) return a.dueTimeMs - b.dueTimeMs;
            if (a.priority !== b.priority) return a.priority - b.priority;
            return a.sequence - b.sequence;
        });
    }

    private async flushMicrotasks(): Promise<void> {
        await new Promise(resolve => process.nextTick(resolve));
    }

    private toSnapshot(task: ScheduledTaskRecord): ScheduledTaskSnapshot {
        const snapshot: ScheduledTaskSnapshot = {
            id: task.id,
            scheduledAt: new Date(task.scheduledAtMs),
            dueAt: new Date(task.dueTimeMs),
            delayMs: task.delayMs,
            priority: task.priority,
            sequence: task.sequence,
            status: task.status
        };

        if (task.name !== undefined) snapshot.name = task.name;
        if (task.owner !== undefined) snapshot.owner = task.owner;
        if (task.metadata !== undefined) snapshot.metadata = { ...task.metadata };

        return snapshot;
    }

    private nextTaskId(sequence: number): string {
        return `timer-${sequence}`;
    }

    private resolveSchedule(options: ScheduleTaskOptions): { delayMs: number, dueTimeMs: number } {
        const hasDelay = options.delayMs !== undefined;
        const hasDueAt = options.dueAt !== undefined;

        if (hasDelay && hasDueAt) {
            throw new Error('ScheduleTaskOptions must use delayMs or dueAt, not both');
        }

        const delayMs = hasDueAt ? options.dueAt!.getTime() - this.currentTimeMs : options.delayMs ?? 0;
        if (!Number.isFinite(delayMs) || delayMs < 0) {
            throw new Error('Scheduled task delay must be a non-negative finite number');
        }

        return {
            delayMs,
            dueTimeMs: this.currentTimeMs + delayMs
        };
    }

    private async runDueTasks(targetTime: number, maxTasks: number): Promise<number> {
        let executed = 0;

        while (true) {
            this.sortQueue();
            const nextTask = this.queue[0];

            if (!nextTask || nextTask.dueTimeMs > targetTime) {
                break;
            }

            this.queue.shift();

            if (nextTask.status === 'cancelled') {
                continue;
            }

            executed++;
            if (executed > maxTasks) {
                throw new Error(`SimulatedClock exceeded maxTasks=${maxTasks} while advancing virtual time`);
            }

            this.currentTimeMs = nextTask.dueTimeMs;
            await nextTask.callback();
            await this.flushMicrotasks();
        }

        return executed;
    }

    public now(): Date {
        return new Date(this.currentTimeMs);
    }

    public async advance(ms: number, options: AdvanceTimeOptions = {}): Promise<void> {
        if (!Number.isFinite(ms) || ms < 0) {
            throw new Error('SimulatedClock.advance requires a non-negative finite duration');
        }

        const maxTasks = options.maxTasks ?? 1000;
        const targetTime = this.currentTimeMs + ms;
        await this.runDueTasks(targetTime, maxTasks);
        this.currentTimeMs = targetTime;
        await this.flushMicrotasks();
    }

    public async runUntilIdle(options: RunUntilIdleOptions = {}): Promise<void> {
        const maxTasks = options.maxTasks ?? 1000;
        let executed = 0;

        while (this.pendingScheduledTasks().length > 0) {
            if (executed >= maxTasks) {
                throw new Error(`SimulatedClock exceeded maxTasks=${maxTasks} while running until idle`);
            }

            this.sortQueue();
            const nextTask = this.queue.find(task => task.status === 'scheduled')!;
            executed += await this.runDueTasks(nextTask.dueTimeMs, maxTasks - executed);
        }

        await this.flushMicrotasks();
    }

    /**
     * Backward-compatible scheduling helper. New app code should prefer
     * scheduleTask so it can attach ownership, priority, and metadata.
     */
    public schedule(callback: ScheduledTaskCallback, delayMs: number): TimerHandle {
        return this.scheduleTask(callback, { delayMs });
    }

    public scheduleTask(callback: ScheduledTaskCallback, options: ScheduleTaskOptions = {}): TimerHandle {
        const sequence = this.nextSequence++;
        const { delayMs, dueTimeMs } = this.resolveSchedule(options);
        const id = options.id ?? this.nextTaskId(sequence);

        if (this.tasksById.has(id)) {
            throw new Error(`Scheduled task id already exists: ${id}`);
        }

        const task: ScheduledTaskRecord = {
            id,
            callback,
            scheduledAtMs: this.currentTimeMs,
            dueTimeMs,
            delayMs,
            priority: options.priority ?? 0,
            sequence,
            status: 'scheduled',
            name: options.name,
            owner: options.owner,
            metadata: options.metadata ? { ...options.metadata } : undefined
        };

        this.queue.push(task);
        this.tasksById.set(id, task);

        return new SimulatedTimerHandle(id, this);
    }

    public cancelScheduledTask(id: string): boolean {
        const task = this.tasksById.get(id);
        if (!task || task.status === 'cancelled') return false;

        task.status = 'cancelled';
        return true;
    }

    public pendingScheduledTasks(): ScheduledTaskSnapshot[] {
        this.sortQueue();
        return this.queue
            .filter(task => task.status === 'scheduled')
            .map(task => this.toSnapshot(task));
    }

    public getScheduledTaskSnapshot(id: string): ScheduledTaskSnapshot {
        const task = this.tasksById.get(id);
        if (!task) throw new Error(`Scheduled task not found: ${id}`);

        return this.toSnapshot(task);
    }
}
