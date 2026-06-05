import { BaseCtx, TrustLevel } from './BaseCtx';

/**
 * Represents untrusted input from the outside world.
 */
export interface ExternalCtx extends BaseCtx {
    readonly trustLevel: TrustLevel.External;
}
