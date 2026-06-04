import { BaseCtx } from '../context/BaseCtx';
import { Logger } from './Logger';

export type AuditOutcome = 'allowed' | 'denied' | 'succeeded' | 'failed';

export interface AuditEvent {
    readonly action: string;
    readonly resource: string;
    readonly outcome: AuditOutcome;
    readonly metadata?: Record<string, unknown>;
}

export class AuditLogger {
    static record(ctx: BaseCtx, event: AuditEvent): void {
        Logger.info(`[Audit] ${event.action}`, {
            traceId: ctx.traceId,
            principal: ctx.principal,
            trustLevel: ctx.trustLevel,
            audit: {
                action: event.action,
                resource: event.resource,
                outcome: event.outcome
            },
            ...event.metadata
        });
    }
}
