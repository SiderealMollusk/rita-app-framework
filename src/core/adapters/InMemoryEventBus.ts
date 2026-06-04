import { BaseCtx } from '../context/BaseCtx';
import { CommandCtx } from '../context/CommandCtx';
import { EventBusPort, DomainEvent, EventHandler } from '../ports/EventBusPort';
import { Logger } from '../telemetry/Logger';
import { Tracer } from '../telemetry/Tracer';

/**
 * Synchronous in-memory implementation of the EventBus.
 * Designed for deterministic execution in simulations.
 */
export class InMemoryEventBus implements EventBusPort {
    private handlers = new Map<string, EventHandler[]>();

    public async publish(ctx: BaseCtx, event: DomainEvent): Promise<void> {
        const uow = (ctx as Partial<CommandCtx>).uow;
        if (uow) {
            uow.registerEvent(ctx, event);
            return;
        }

        const span = Tracer.startSpan(`[EventBus] Publish ${event.name}`, ctx);

        try {
            Logger.info(`[EventBus] Publishing event: ${event.name}`, {
                traceId: ctx.traceId,
                summary: `Published event ${event.name}`,
                payload: event.payload
            });

            const eventHandlers = this.handlers.get(event.name) || [];

            // Execute handlers sequentially for determinism
            for (const handler of eventHandlers) {
                await handler(ctx, event);
            }

            span.end();
        } catch (err: unknown) {
            const error = err as Error;
            Logger.error(`[EventBus] Failed to publish event: ${event.name}`, {
                traceId: ctx.traceId,
                summary: `Failed to publish event ${event.name}: ${error.message}`,
                error: error.message
            });
            span.recordException(error);
            span.end();
            throw err;
        }
    }

    public subscribe(eventName: string, handler: EventHandler): void {
        const eventHandlers = this.handlers.get(eventName) || [];
        eventHandlers.push(handler);
        this.handlers.set(eventName, eventHandlers);
    }
}
