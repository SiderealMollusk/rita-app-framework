export type ScheduledTaskCallback = () => Promise<void>;

export type ScheduledTaskStatus = 'scheduled' | 'cancelled';

export interface ScheduleTaskOptions {
    id?: string;
    name?: string;
    owner?: string;
    delayMs?: number;
    dueAt?: Date;
    priority?: number;
    metadata?: Record<string, unknown>;
}

export interface ScheduledTaskSnapshot {
    id: string;
    name?: string;
    owner?: string;
    scheduledAt: Date;
    dueAt: Date;
    delayMs: number;
    priority: number;
    sequence: number;
    status: ScheduledTaskStatus;
    metadata?: Record<string, unknown>;
}

export interface TimerHandle {
    id: string;
    cancel(): boolean;
    snapshot(): ScheduledTaskSnapshot;
}

export interface AdvanceTimeOptions {
    maxTasks?: number;
}

export interface RunUntilIdleOptions {
    maxTasks?: number;
}

export interface SchedulerPort {
    scheduleTask(callback: ScheduledTaskCallback, options?: ScheduleTaskOptions): TimerHandle;
    cancelScheduledTask(id: string): boolean;
    pendingScheduledTasks(): ScheduledTaskSnapshot[];
    advance(ms: number, options?: AdvanceTimeOptions): Promise<void>;
    runUntilIdle(options?: RunUntilIdleOptions): Promise<void>;
}
