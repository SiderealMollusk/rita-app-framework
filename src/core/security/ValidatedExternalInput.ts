import { ZodSchema } from 'zod';
import { ExternalCtx } from '../context/ExternalCtx';
import { TrustLevel } from '../context/BaseCtx';
import { RitaClock } from '../domain/RitaClock';

export interface ValidatedExternalInput<T> {
    readonly value: T;
    readonly source: string;
    readonly traceId: string;
    readonly trustLevel: TrustLevel.External;
    readonly validatedAt: Date;
}

export function validateExternalInput<T>(
    ctx: ExternalCtx,
    schema: ZodSchema<T>,
    raw: unknown,
    source = 'external'
): ValidatedExternalInput<T> {
    return Object.freeze({
        value: schema.parse(raw),
        source,
        traceId: ctx.traceId,
        trustLevel: ctx.trustLevel,
        validatedAt: RitaClock.now()
    });
}
