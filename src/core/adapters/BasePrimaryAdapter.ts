import { PrimaryPort } from '../ports/PrimaryPort';
import { ExternalCtx } from '../context/ExternalCtx';
import { ContextFactory } from '../context/promotion/ContextFactory';
import { ZodSchema } from 'zod';
import { validateExternalInput, ValidatedExternalInput } from '../security/ValidatedExternalInput';

/**
 * Base class for all inbound boundaries (HTTP, CLI, Events).
 *
 * Responsibilities:
 * - Parse and Validate input
 * - Authenticate and Create Context
 * - Invoke Use Cases
 *
 * @deprecated Use StrictPrimaryAdapter instead for better safety and enforcement.
 */
export abstract class BasePrimaryAdapter implements PrimaryPort {
    protected readonly name: string;

    constructor() {
        this.name = this.constructor.name;
    }

    /**
     * Initial entry point for any external request.
     */
    protected createExternalCtx(traceId?: string): ExternalCtx {
        return ContextFactory.createExternal(traceId);
    }

    protected validateExternalInput<T>(
        ctx: ExternalCtx,
        schema: ZodSchema<T>,
        raw: unknown,
        source = this.name
    ): ValidatedExternalInput<T> {
        return validateExternalInput(ctx, schema, raw, source);
    }
}
