import { BaseCtx } from '../context/BaseCtx';
import { Logger } from './Logger';
import { LogTemplate } from './LogTemplate';

export type AuditOutcome = 'allowed' | 'denied' | 'succeeded' | 'failed';

export interface AuditEvent {
    readonly action: string;
    readonly resource: string;
    readonly outcome: AuditOutcome;
    readonly summary?: string;
    readonly summaryTemplate?: string;
    readonly metadata?: Record<string, unknown>;
}

export class AuditLogger {
    static record(ctx: BaseCtx, event: AuditEvent): void {
        const summary = event.summary || LogTemplate.render(
            event.summaryTemplate || '{action} {outcome} on {resource}',
            {
                action: event.action,
                outcome: event.outcome,
                resource: event.resource,
                principal: ctx.principal,
                trustLevel: ctx.trustLevel
            }
        );

        Logger.info(`[Audit] ${event.action}`, {
            traceId: ctx.traceId,
            principal: ctx.principal,
            trustLevel: ctx.trustLevel,
            summary,
            audit: {
                action: event.action,
                resource: event.resource,
                outcome: event.outcome
            },
            ...event.metadata
        });
    }
}
