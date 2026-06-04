import { IdGeneratorPort } from '../ports/IdGeneratorPort';
import { randomUUID } from 'node:crypto';

export class UuidIdGenerator implements IdGeneratorPort {
    generate(prefix?: string): string {
        const id = randomUUID();
        return prefix ? `${prefix}-${id}` : id;
    }
}
