import { RitaClock } from '../domain/RitaClock';
import { Redactor } from '../security/Redactor';

type LogMeta = Record<string, unknown>;

export class Logger {
    private static format(level: string, message: string, meta: LogMeta = {}): string {
        const cleanMeta = Redactor.redact(meta) as LogMeta;
        const entry: Record<string, unknown> = {
            timestamp: RitaClock.now().toISOString(),
            level,
            message,
            traceId: cleanMeta.traceId,
            spanId: cleanMeta.spanId,
            component: cleanMeta.component,
            metadata: { ...cleanMeta }
        };

        // If evolution or snapshot are in meta, promote them to top level as per spec
        if (cleanMeta.evolution) {
            entry.evolution = cleanMeta.evolution;
            delete (entry.metadata as LogMeta).evolution;
        }
        if (cleanMeta.snapshot) {
            entry.snapshot = cleanMeta.snapshot;
            delete (entry.metadata as LogMeta).snapshot;
        }

        // Clean up redundant fields in metadata
        delete (entry.metadata as LogMeta).traceId;
        delete (entry.metadata as LogMeta).spanId;
        delete (entry.metadata as LogMeta).component;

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
