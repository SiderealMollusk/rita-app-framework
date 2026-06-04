import { Tracer } from '../Tracer';
import { Logger } from '../Logger';
import { AuditLogger } from '../AuditLogger';
import { LogTemplate } from '../LogTemplate';
import { ContextFactory } from '../../context/promotion/ContextFactory';

describe('Telemetry', () => {
    describe('Tracer', () => {
        it('should start a span and allow ending it', () => {
            const ctx = ContextFactory.createExternal();
            const span = Tracer.startSpan('test', ctx);
            expect(span.traceId).toBe(ctx.traceId);
            expect(() => span.end()).not.toThrow();
            expect(() => span.recordException(new Error('test'))).not.toThrow();
        });
    });

    describe('Logger', () => {
        let logSpy: jest.SpyInstance;
        let errorSpy: jest.SpyInstance;
        let debugSpy: jest.SpyInstance;

        beforeEach(() => {
            logSpy = jest.spyOn(console, 'log').mockImplementation();
            errorSpy = jest.spyOn(console, 'error').mockImplementation();
            debugSpy = jest.spyOn(console, 'debug').mockImplementation();
        });

        afterEach(() => {
            logSpy.mockRestore();
            errorSpy.mockRestore();
            debugSpy.mockRestore();
            delete process.env.DEBUG;
        });

        it('should log info with and without meta', () => {
            Logger.info('test info', { key: 'val' });
            const entry = JSON.parse(logSpy.mock.calls[0][0]);
            expect(entry.level).toBe('INFO');
            expect(entry.message).toBe('test info');
            expect(entry.metadata.key).toBe('val');

            Logger.info('no meta');
            const entry2 = JSON.parse(logSpy.mock.calls[1][0]);
            expect(entry2.message).toBe('no meta');
        });

        it('should promote evolution and snapshot and redact secrets', () => {
            Logger.info('evolved', {
                traceId: 'trace-1',
                component: 'Component',
                token: 'secret-token',
                nested: { password: 'secret-password' },
                evolution: { status: 'READY' },
                snapshot: { status: 'READY' }
            });

            const entry = JSON.parse(logSpy.mock.calls[0][0]);
            expect(entry.traceId).toBe('trace-1');
            expect(entry.component).toBe('Component');
            expect(entry.metadata.token).toBe('[REDACTED]');
            expect(entry.metadata.nested.password).toBe('[REDACTED]');
            expect(entry.evolution.status).toBe('READY');
            expect(entry.snapshot.status).toBe('READY');
            expect(entry.metadata.evolution).toBeUndefined();
            expect(entry.metadata.snapshot).toBeUndefined();
            expect(entry.metadata.traceId).toBeUndefined();
            expect(entry.metadata.component).toBeUndefined();
        });

        it('should promote optional human-readable summaries', () => {
            Logger.info('machine event', {
                summary: 'Virgil moved LAB-32 to Human Review',
                cardId: 'LAB-32'
            });

            const entry = JSON.parse(logSpy.mock.calls[0][0]);
            expect(entry.summary).toBe('Virgil moved LAB-32 to Human Review');
            expect(entry.metadata.summary).toBeUndefined();
            expect(entry.metadata.cardId).toBe('LAB-32');
        });

        it('should log error with and without meta', () => {
            Logger.error('test error');
            const entry = JSON.parse(errorSpy.mock.calls[0][0]);
            expect(entry.level).toBe('ERROR');
            expect(entry.message).toBe('test error');

            Logger.error('error with meta', { err: 'oops' });
            const entry2 = JSON.parse(errorSpy.mock.calls[1][0]);
            expect(entry2.metadata.err).toBe('oops');
        });

        it('should log debug when DEBUG env is set', () => {
            process.env.DEBUG = 'true';
            Logger.debug('test debug');
            const entry = JSON.parse(debugSpy.mock.calls[0][0]);
            expect(entry.level).toBe('DEBUG');
            expect(entry.message).toBe('test debug');

            Logger.debug('debug with meta', { d: 1 });
            const entry2 = JSON.parse(debugSpy.mock.calls[1][0]);
            expect(entry2.metadata.d).toBe(1);
        });

        it('should not log debug when DEBUG env is not set', () => {
            Logger.debug('test debug');
            expect(debugSpy).not.toHaveBeenCalled();
        });

        it('should record audit events as structured redacted logs', () => {
            const ctx = ContextFactory.promoteToInternal(ContextFactory.createExternal('trace-audit'), 'virgil');

            AuditLogger.record(ctx, {
                action: 'plane.card.move',
                resource: 'LAB-32',
                outcome: 'succeeded',
                metadata: {
                    token: 'secret-token'
                }
            });

            const entry = JSON.parse(logSpy.mock.calls[0][0]);
            expect(entry.message).toBe('[Audit] plane.card.move');
            expect(entry.summary).toBe('plane.card.move succeeded on LAB-32');
            expect(entry.traceId).toBe('trace-audit');
            expect(entry.metadata.principal).toBe('virgil');
            expect(entry.metadata.trustLevel).toBe('internal');
            expect(entry.metadata.audit.resource).toBe('LAB-32');
            expect(entry.metadata.audit.outcome).toBe('succeeded');
            expect(entry.metadata.token).toBe('[REDACTED]');
        });

        it('should allow audit events to provide template or explicit summaries', () => {
            const ctx = ContextFactory.promoteToInternal(ContextFactory.createExternal('trace-template'), 'virgil');

            AuditLogger.record(ctx, {
                action: 'affine.page.publish',
                resource: 'Meeting Digest',
                outcome: 'allowed',
                summaryTemplate: '{principal} allowed {action} for {resource}'
            });
            AuditLogger.record(ctx, {
                action: 'plane.task.create',
                resource: 'LAB-99',
                outcome: 'denied',
                summary: 'Blocked task creation until review passes'
            });

            const templated = JSON.parse(logSpy.mock.calls[0][0]);
            const explicit = JSON.parse(logSpy.mock.calls[1][0]);

            expect(templated.summary).toBe('virgil allowed affine.page.publish for Meeting Digest');
            expect(explicit.summary).toBe('Blocked task creation until review passes');
        });
    });

    describe('LogTemplate', () => {
        it('should render missing template values as blanks', () => {
            expect(LogTemplate.render('{actor} did {action} on {missing}', {
                actor: 'Virgil',
                action: 'review'
            })).toBe('Virgil did review on ');
        });
    });
});
