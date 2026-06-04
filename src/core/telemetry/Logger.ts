import { RitaClock } from '../domain/RitaClock';
import { Redactor } from '../security/Redactor';

export type LogMeta = Record<string, unknown> & {
    readonly summary?: string;
};

type MutableLogMeta = Record<string, unknown> & {
    summary?: string;
};

export class Logger {
    private static format(level: string, message: string, meta: LogMeta = {}): string {
        const cleanMeta = Redactor.redact(meta) as LogMeta;
        const metadata: MutableLogMeta = { ...cleanMeta };
        const entry: Record<string, unknown> = {
            timestamp: RitaClock.now().toISOString(),
            level,
            message,
            traceId: cleanMeta.traceId,
            spanId: cleanMeta.spanId,
            component: cleanMeta.component,
            metadata
        };

        if (cleanMeta.summary) {
            entry.summary = cleanMeta.summary;
            delete metadata.summary;
        }

        // If evolution or snapshot are in meta, promote them to top level as per spec
        if (cleanMeta.evolution) {
            entry.evolution = cleanMeta.evolution;
            delete metadata.evolution;
        }
        if (cleanMeta.snapshot) {
            entry.snapshot = cleanMeta.snapshot;
            delete metadata.snapshot;
        }

        // Clean up redundant fields in metadata
        delete metadata.traceId;
        delete metadata.spanId;
        delete metadata.component;

        return JSON.stringify(entry);
    }

    static info(message: string, meta?: LogMeta): void {
        console.log(this.format('INFO', message, meta));
    }
    static error(message: string, meta?: LogMeta): void {
        console.error(this.format('ERROR', message, meta));
    }
    static debug(message: string, meta?: LogMeta): void {
        if (process.env.DEBUG) {
            console.debug(this.format('DEBUG', message, meta));
        }
    }
}
