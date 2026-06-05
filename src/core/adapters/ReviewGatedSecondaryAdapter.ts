import { BaseCtx } from '../context/BaseCtx';
import { BaseSecondaryAdapter } from './BaseSecondaryAdapter';
import { HumanReviewGate, HumanReviewRecord } from '../security/HumanReviewGate';

/**
 * Base class for outbound writes that require a human approval record.
 */
export abstract class ReviewGatedSecondaryAdapter extends BaseSecondaryAdapter {
    protected async safeReviewedExecute<T>(
        ctx: BaseCtx,
        operationName: string,
        review: HumanReviewRecord,
        fn: () => Promise<T>
    ): Promise<T> {
        HumanReviewGate.requireApproved(review, `${this.name}:${operationName}`);
        return this.safeExecute(ctx, operationName, fn);
    }
}
