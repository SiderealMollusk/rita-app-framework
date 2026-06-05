const SECRET_KEY_PATTERN = /(authorization|api[-_]?key|password|secret|token)/i;

export class Redactor {
    static readonly marker = '[REDACTED]';

    static redact(value: unknown): unknown {
        if (Array.isArray(value)) {
            return value.map(item => Redactor.redact(item));
        }

        if (value instanceof Date) {
            return value;
        }

        if (value !== null && typeof value === 'object') {
            return Object.fromEntries(
                Object.entries(value as Record<string, unknown>).map(([key, nested]) => [
                    key,
                    SECRET_KEY_PATTERN.test(key) ? Redactor.marker : Redactor.redact(nested)
                ])
            );
        }

        return value;
    }
}
