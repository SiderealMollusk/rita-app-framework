import { ForbiddenError } from '../errors/ForbiddenError';

export type HumanReviewDecision = 'approved' | 'rejected' | 'pending';

export interface HumanReviewRecord {
    readonly id: string;
    readonly decision: HumanReviewDecision;
    readonly reviewer: string;
    readonly reviewedAt: Date;
    readonly reason?: string;
}

export class HumanReviewGate {
    static requireApproved(review: HumanReviewRecord, operationName = 'external write'): void {
        if (review.decision !== 'approved') {
            throw new ForbiddenError(`Human review required before ${operationName}`);
        }
    }
}
