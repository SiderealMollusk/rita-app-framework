export class LogTemplate {
    static render(template: string, values: Record<string, unknown>): string {
        return template.replace(/\{([a-zA-Z0-9_.-]+)\}/g, (_match, key: string) => {
            const value = values[key];
            return value === undefined || value === null ? '' : String(value);
        });
    }
}
