import { BasePrimaryAdapter } from '../BasePrimaryAdapter';
import { TrustLevel } from '../../context/BaseCtx';
import { z } from 'zod';

describe('BasePrimaryAdapter', () => {
    class TestAdapter extends BasePrimaryAdapter {
        public testCreateCtx(traceId?: string) {
            return this.createExternalCtx(traceId);
        }

        public testValidate(raw: unknown) {
            const ctx = this.createExternalCtx('trace-primary');
            return this.validateExternalInput(ctx, z.object({ id: z.string() }), raw);
        }
    }

    it('should create an external context', () => {
        const adapter = new TestAdapter();
        const ctx = adapter.testCreateCtx('test-trace');
        expect(ctx.traceId).toBe('test-trace');
        expect(ctx.trustLevel).toBe(TrustLevel.External);
    });

    it('should have a name based on the constructor', () => {
        const adapter = new TestAdapter();
        // @ts-ignore - accessing protected for test
        expect(adapter.name).toBe('TestAdapter');
    });

    it('should validate external input with adapter provenance', () => {
        const adapter = new TestAdapter();
        const validated = adapter.testValidate({ id: 'item-1' });
        expect(validated.value.id).toBe('item-1');
        expect(validated.source).toBe('TestAdapter');
        expect(validated.traceId).toBe('trace-primary');
    });
});
