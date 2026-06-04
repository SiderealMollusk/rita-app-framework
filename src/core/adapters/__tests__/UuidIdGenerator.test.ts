import { UuidIdGenerator } from '../UuidIdGenerator';

describe('UuidIdGenerator', () => {
    it('should generate ID with prefix', () => {
        const gen = new UuidIdGenerator();
        expect(gen.generate('p')).toMatch(/^p-[0-9a-f-]{36}$/);
    });

    it('should generate ID without prefix', () => {
        const gen = new UuidIdGenerator();
        expect(gen.generate()).toMatch(/^[0-9a-f-]{36}$/);
    });
});
