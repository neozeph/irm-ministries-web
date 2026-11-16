import type { ChurchBackup } from './backup';
export const BACKUP_MAX_BYTES = 20 * 1024 * 1024;
export class BackupValidationError extends Error {
    constructor(field: string) {
        super(`Invalid backup field ${field}. Nothing was restored.`);
        this.name = 'BackupValidationError';
    }
}
const fields = {
    church: ['id', 'church_name', 'pastor', 'address', 'updated_at'],
    groups: ['code', 'display_name'],
    members: ['id', 'full_name', 'category_code', 'status', 'contact_number', 'address', 'added_on', 'created_at', 'updated_at'],
    services: ['id', 'service_date', 'service_time', 'created_at'],
    attendance: ['id', 'service_id', 'member_id', 'is_present', 'created_at', 'updated_at'],
    giving: ['id', 'service_id', 'giving_date', 'member_id', 'giving_type', 'giving_method', 'amount', 'created_at', 'updated_at'],
} as const;
const fail = (field: string): never => {
    throw new BackupValidationError(field);
};
function object(value: unknown, field: string): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return fail(field);
    return value as Record<string, unknown>;
}
function date(value: unknown, field: string, timestamp = true) {
    if (typeof value !== 'string') return fail(field);
    const pattern = timestamp
        ? /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d{1,6})?(Z|[+-]((0\d|1[0-3]):[0-5]\d|14:00))$/
        : /^\d{4}-\d{2}-\d{2}$/;
    if (!pattern.test(value) || value.startsWith('0000')) return fail(field);
    const parsed = new Date(value.slice(0, 10) + 'T00:00:00Z');
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value.slice(0, 10)
        || (timestamp && !Number.isFinite(Date.parse(value)))) return fail(field);
}
// A streaming lexical pass preserves amount scale before JSON.parse can erase
// excess trailing fractional zeros or exponent notation. It never inspects text
// inside another field as if it were a JSON property and rejects duplicate keys.
function checkOriginalJson(text: string) {
    let i = 0;
    const number = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
    const ws = () => { while (/[\x20\t\r\n]/.test(text[i] ?? '') && i < text.length)
        i++; };
    const string = () => { const start = i++; while (i < text.length) {
        if (text[i] === '\\') {
            i += 2;
            continue;
        }
        if (text[i++] === '"')
            return JSON.parse(text.slice(start, i)) as string;
    } return fail('structure'); };
    const value = (path: (string | number)[], depth: number): void => {
        if (depth > 32)
            fail('depth');
        ws();
        const amount = path.length === 3 && path[0] === 'giving' && typeof path[1] === 'number' && path[2] === 'amount';
        const field = amount ? `giving[${Number(path[1]) + 1}].amount` : 'structure';
        const c = text[i];
        if (c === '{') {
            if (amount)
                fail(field);
            i++;
            ws();
            const seen = new Set<string>();
            if (text[i] === '}') {
                i++;
                return;
            }
            while (true) {
                ws();
                if (text[i] !== '"')
                    fail('structure');
                const key = string();
                if (seen.has(key))
                    fail('duplicateFields');
                seen.add(key);
                ws();
                if (text[i++] !== ':')
                    fail('structure');
                value([...path, key], depth + 1);
                ws();
                if (text[i] === '}') {
                    i++;
                    return;
                }
                if (text[i++] !== ',')
                    fail('structure');
            }
        }
        else if (c === '[') {
            if (amount)
                fail(field);
            i++;
            ws();
            if (text[i] === ']') {
                i++;
                return;
            }
            let position = 0;
            while (true) {
                value([...path, position++], depth + 1);
                ws();
                if (text[i] === ']') {
                    i++;
                    return;
                }
                if (text[i++] !== ',')
                    fail('structure');
            }
        }
        else if (c === '"') {
            if (amount)
                fail(field);
            string();
        }
        else {
            number.lastIndex = i;
            const match = number.exec(text);
            if (match) {
                if (amount && !/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/.test(match[0]))
                    fail(field);
                i = number.lastIndex;
            }
            else {
                if (amount)
                    fail(field);
                const literal = ['true', 'false', 'null'].find(v => text.startsWith(v, i));
                if (!literal)
                    fail('structure');
                i += literal!.length;
            }
        }
    };
    try {
        value([], 0);
        ws();
        if (i !== text.length)
            fail('structure');
    }
    catch (error) {
        if (error instanceof BackupValidationError)
            throw error;
        fail('structure');
    }
}
export function parseBackupDocument(text: string): ChurchBackup {
    if (text.length > BACKUP_MAX_BYTES || new Blob([text]).size > BACKUP_MAX_BYTES)
        fail('size');
    checkOriginalJson(text);
    const b = object(JSON.parse(text), 'root');
    if (b.format !== 'irm-church-backup')
        fail('format');
    if (b.version !== 1)
        fail('version');
    date(b.exportedAt, 'exportedAt');
    if (Object.keys(b).some(k => !['format', 'version', 'exportedAt', ...Object.keys(fields)].includes(k)))
        fail('fields');
    for (const section of Object.keys(fields) as (keyof typeof fields)[]) {
        const rows = section === 'church' ? [b.church] : b[section];
        if (!Array.isArray(rows) || rows.length > 50000)
            fail(section);
        for (let index = 0; index < (rows as unknown[]).length; index++) {
            const location = section === 'church' ? 'church' : `${section}[${index + 1}]`, row = object((rows as unknown[])[index], location), allowed = fields[section] as readonly string[];
            if (Object.keys(row).some(k => !allowed.includes(k)))
                fail(location + '.fields');
            for (const key of allowed) {
                const v = row[key], field = location + '.' + key;
                if (v === null && ((section === 'members' && ['contact_number', 'address'].includes(key)) || (section === 'giving' && ['service_id', 'member_id', 'giving_method'].includes(key))))
                    continue;
                if (key === 'amount') {
                    if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || v >= 1e10 || !/^(0|[1-9]\d{0,9})(\.\d{1,2})?$/.test(String(v)))
                        fail(field);
                }
                else if (key === 'is_present' || (section === 'church' && key === 'id')) {
                    if (typeof v !== 'boolean')
                        fail(field);
                }
                else {
                    if (typeof v !== 'string')
                        fail(field);
                    if (key === 'service_time' && !/^([01]\d|2[0-3]):[0-5]\d:00$/.test(v as string))
                        fail(field);
                    else if (['created_at', 'updated_at'].includes(key))
                        date(v, field);
                    else if (['added_on', 'service_date', 'giving_date'].includes(key))
                        date(v, field, false);
                    else if (['id', 'service_id', 'member_id'].includes(key) && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v as string))
                        fail(field);
                }
            }
        }
    }
    return b as unknown as ChurchBackup;
}
