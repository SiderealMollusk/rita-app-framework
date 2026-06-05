import { BaseCtx } from '../context/BaseCtx';

export interface DomainEvent {
    readonly name: string;
    readonly timestamp: Date;
    // Domain events carry app-specific envelopes; concrete flows can specialize locally.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    readonly payload: any;
}

export type EventHandler = (ctx: BaseCtx, event: DomainEvent) => Promise<void>;

/**
 * Port for dispatching and subscribing to domain events.
 */
export interface EventBusPort {
    /**
     * Publishes an event to the bus.
     */
    publish(ctx: BaseCtx, event: DomainEvent): Promise<void>;

    /**
     * Subscribes a handler to a specific event name.
     */
    subscribe(eventName: string, handler: EventHandler): void;
}
