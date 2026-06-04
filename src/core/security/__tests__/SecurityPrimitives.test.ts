import { z } from 'zod';
import { ContextFactory } from '../../context/promotion/ContextFactory';
import { TrustLevel } from '../../context/BaseCtx';
import { Redactor } from '../Redactor';
import { validateExternalInput } from '../ValidatedExternalInput';
import { HumanReviewGate, HumanReviewRecord } from '../HumanReviewGate';
import { ReviewGatedSecondaryAdapter } from '../../adapters/ReviewGatedSecondaryAdapter';

describe('Security primitives', () => {
    describe('Redactor', () => {
        it('should redact secret-shaped fields recursively', () => {
            const redacted = Redactor.redact({
                token: 'abc',
                createdAt: new Date('2026-06-04T00:00:00Z'),
                nested: {
                    password: 'pw',
                    safe: 'ok'
                },
                list: [{ apiKey: 'key' }, 'plain'],
                count: 2
            }) as Record<string, unknown>;

            expect(redacted.token).toBe(Redactor.marker);
            expect((redacted.nested as Record<string, unknown>).password).toBe(Redactor.marker);
            expect((redacted.nested as Record<string, unknown>).safe).toBe('ok');
            expect(((redacted.list as Record<string, unknown>[])[0]).apiKey).toBe(Redactor.marker);
            expect((redacted.list as unknown[])[1]).toBe('plain');
            expect(redacted.count).toBe(2);
            expect(redacted.createdAt).toBeInstanceOf(Date);
            expect(Redactor.redact(null)).toBeNull();
        });
    });

    describe('ValidatedExternalInput', () => {
        it('should parse external input into a frozen provenance wrapper', () => {
            const ctx = ContextFactory.createExternal('trace-validated');
            const schema = z.object({ id: z.string(), count: z.number() });

            const validated = validateExternalInput(ctx, schema, { id: 'a', count: 1 }, 'otter');

            expect(validated.value.id).toBe('a');
            expect(validated.source).toBe('otter');
            expect(validated.traceId).toBe('trace-validated');
            expect(validated.trustLevel).toBe(TrustLevel.External);
            expect(validated.validatedAt).toBeInstanceOf(Date);
            expect(Object.isFrozen(validated)).toBe(true);
            expect(() => validateExternalInput(ctx, schema, { id: 'a', count: '1' })).toThrow();
        });
    });

    describe('HumanReviewGate', () => {
        const approved: HumanReviewRecord = {
            id: 'review-1',
            decision: 'approved',
            reviewer: 'virgil',
            reviewedAt: new Date('2026-06-04T00:00:00Z')
        };

        it('should allow approved reviews and reject non-approved reviews', () => {
            expect(() => HumanReviewGate.requireApproved(approved, 'plane write')).not.toThrow();
            expect(() => HumanReviewGate.requireApproved(approved)).not.toThrow();

            expect(() => HumanReviewGate.requireApproved({
                ...approved,
                decision: 'pending'
            }, 'plane write')).toThrow('Human review required before plane write');

            expect(() => HumanReviewGate.requireApproved({
                ...approved,
                decision: 'rejected'
            }, 'affine write')).toThrow('Human review required before affine write');
        });

        it('should gate secondary adapter writes', async () => {
            class PlaneAdapter extends ReviewGatedSecondaryAdapter {
                public async moveToHumanReview(ctx = ContextFactory.createExternal(), review = approved) {
                    return this.safeReviewedExecute(ctx, 'moveCard', review, async () => 'moved');
                }
            }

            const adapter = new PlaneAdapter();

            await expect(adapter.moveToHumanReview()).resolves.toBe('moved');
            await expect(adapter.moveToHumanReview(ContextFactory.createExternal(), {
                ...approved,
                decision: 'pending'
            })).rejects.toThrow('Human review required before PlaneAdapter:moveCard');
        });
    });
});
