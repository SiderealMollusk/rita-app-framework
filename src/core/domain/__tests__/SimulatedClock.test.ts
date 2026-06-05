import { SimulatedClock } from '../SimulatedClock';

describe('SimulatedClock', () => {
    it('should initialize with default time if not provided', () => {
        const clock = new SimulatedClock();
        expect(clock.now().getTime()).toBe(0);
    });

    it('should return the current time', () => {
        const clock = new SimulatedClock(1000);
        expect(clock.now().getTime()).toBe(1000);
    });

    it('should advance time', async () => {
        const clock = new SimulatedClock(0);
        await clock.advance(500);
        expect(clock.now().getTime()).toBe(500);
    });

    it('should execute scheduled tasks when advancing', async () => {
        const clock = new SimulatedClock(0);
        const task = jest.fn().mockResolvedValue(undefined);

        const handle = clock.schedule(task, 100);
        await clock.advance(200);

        expect(task).toHaveBeenCalled();
        expect(handle.id).toBe('timer-1');
        expect(clock.now().getTime()).toBe(200);
    });

    it('should execute tasks in chronological order', async () => {
        const clock = new SimulatedClock(0);
        const executionOrder: number[] = [];

        // Use multiple tasks to ensure sort comparator is covered
        clock.schedule(async () => { executionOrder.push(200); }, 200);
        clock.schedule(async () => { executionOrder.push(100); }, 100);
        clock.schedule(async () => { executionOrder.push(150); }, 150);

        await clock.advance(300);

        expect(executionOrder).toEqual([100, 150, 200]);
    });

    it('should execute same-time tasks by priority then schedule order', async () => {
        const clock = new SimulatedClock(0);
        const executionOrder: string[] = [];

        clock.scheduleTask(async () => { executionOrder.push('normal-first'); }, { delayMs: 100, priority: 0 });
        clock.scheduleTask(async () => { executionOrder.push('high-priority'); }, { delayMs: 100, priority: -10 });
        clock.scheduleTask(async () => { executionOrder.push('normal-second'); }, { delayMs: 100, priority: 0 });

        await clock.advance(100);

        expect(executionOrder).toEqual(['high-priority', 'normal-first', 'normal-second']);
    });

    it('should expose scheduled task snapshots with ownership metadata', () => {
        const clock = new SimulatedClock(1000);
        const handle = clock.scheduleTask(async () => undefined, {
            id: 'flow-wakeup',
            name: 'resume-flow',
            owner: 'FlowRuntime',
            delayMs: 500,
            priority: 2,
            metadata: { flowId: 'flow-1' }
        });

        expect(handle.id).toBe('flow-wakeup');
        expect(handle.snapshot()).toEqual({
            id: 'flow-wakeup',
            name: 'resume-flow',
            owner: 'FlowRuntime',
            scheduledAt: new Date(1000),
            dueAt: new Date(1500),
            delayMs: 500,
            priority: 2,
            sequence: 1,
            status: 'scheduled',
            metadata: { flowId: 'flow-1' }
        });
        expect(clock.pendingScheduledTasks()).toEqual([handle.snapshot()]);
    });

    it('should schedule by absolute dueAt', async () => {
        const clock = new SimulatedClock(1000);
        const task = jest.fn().mockResolvedValue(undefined);

        clock.scheduleTask(task, { dueAt: new Date(1250) });
        await clock.advance(249);
        expect(task).not.toHaveBeenCalled();

        await clock.advance(1);
        expect(task).toHaveBeenCalledTimes(1);
        expect(clock.now().getTime()).toBe(1250);
    });

    it('should schedule immediate work when options are omitted', async () => {
        const clock = new SimulatedClock(0);
        const task = jest.fn().mockResolvedValue(undefined);

        const handle = clock.scheduleTask(task);

        expect(handle.snapshot().delayMs).toBe(0);
        await clock.advance(0);
        expect(task).toHaveBeenCalledTimes(1);
    });

    it('should cancel scheduled tasks through handles or ids', async () => {
        const clock = new SimulatedClock(0);
        const task1 = jest.fn().mockResolvedValue(undefined);
        const task2 = jest.fn().mockResolvedValue(undefined);

        const handle = clock.scheduleTask(task1, { delayMs: 100 });
        clock.scheduleTask(task2, { id: 'manual', delayMs: 100 });

        expect(handle.cancel()).toBe(true);
        expect(clock.cancelScheduledTask('manual')).toBe(true);
        expect(clock.cancelScheduledTask('manual')).toBe(false);
        expect(handle.snapshot().status).toBe('cancelled');
        expect(clock.pendingScheduledTasks()).toEqual([]);

        await clock.advance(100);
        expect(task1).not.toHaveBeenCalled();
        expect(task2).not.toHaveBeenCalled();
    });

    it('should run until idle', async () => {
        const clock = new SimulatedClock(0);
        const task1 = jest.fn().mockResolvedValue(undefined);
        const task2 = jest.fn().mockImplementation(async () => {
            clock.schedule(task1, 100);
        });

        clock.schedule(task2, 100);
        await clock.runUntilIdle();

        expect(task2).toHaveBeenCalled();
        expect(task1).toHaveBeenCalled();
        expect(clock.now().getTime()).toBe(200);
    });

    it('should handle advancing past multiple tasks', async () => {
        const clock = new SimulatedClock(0);
        let count = 0;
        clock.schedule(async () => { count++; }, 100);
        clock.schedule(async () => { count++; }, 200);
        await clock.advance(300);
        expect(count).toBe(2);
    });

    it('should not execute tasks in the future when advancing', async () => {
        const clock = new SimulatedClock(0);
        const task = jest.fn().mockResolvedValue(undefined);
        clock.schedule(task, 500);
        await clock.advance(200);
        expect(task).not.toHaveBeenCalled();
        expect(clock.now().getTime()).toBe(200);
    });

    it('should reject invalid scheduling and time travel requests', async () => {
        const clock = new SimulatedClock(100);

        expect(() => clock.scheduleTask(async () => undefined, { delayMs: -1 })).toThrow('non-negative');
        expect(() => clock.scheduleTask(async () => undefined, { dueAt: new Date(99) })).toThrow('non-negative');
        expect(() => clock.scheduleTask(async () => undefined, { delayMs: 1, dueAt: new Date(101) })).toThrow('delayMs or dueAt');
        expect(() => {
            clock.scheduleTask(async () => undefined, { id: 'dupe' });
            clock.scheduleTask(async () => undefined, { id: 'dupe' });
        }).toThrow('already exists');
        await expect(clock.advance(-1)).rejects.toThrow('non-negative');
    });

    it('should guard against runaway advance and runUntilIdle loops', async () => {
        const clock = new SimulatedClock(0);
        clock.schedule(async () => undefined, 0);
        clock.schedule(async () => undefined, 0);

        await expect(clock.advance(0, { maxTasks: 1 })).rejects.toThrow('maxTasks=1');

        const loopClock = new SimulatedClock(0);
        loopClock.schedule(async () => {
            loopClock.schedule(async () => undefined, 0);
        }, 0);

        await expect(loopClock.runUntilIdle({ maxTasks: 1 })).rejects.toThrow('maxTasks=1');
    });

    it('should guard runUntilIdle when executed tasks leave future work behind', async () => {
        const clock = new SimulatedClock(0);
        clock.schedule(async () => {
            clock.schedule(async () => undefined, 1);
        }, 0);

        await expect(clock.runUntilIdle({ maxTasks: 1 })).rejects.toThrow('maxTasks=1');
    });

    it('should throw when inspecting an unknown scheduled task', () => {
        const clock = new SimulatedClock(0);

        expect(() => clock.getScheduledTaskSnapshot('missing')).toThrow('Scheduled task not found: missing');
    });
});
