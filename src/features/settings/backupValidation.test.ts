import { expect, it } from 'vitest';
import { parseBackup } from './backup';
const stamp = '2026-01-01T00:00:00Z';
const id = '00000000-0000-4000-8000-000000000001';
const backup = () => ({ format: 'irm-church-backup', version: 1, exportedAt: stamp, church: { id: true, church_name: 'IRM', pastor: '', address: 'Approved address', updated_at: stamp }, groups: ['Kalalakihan', 'Kababaihan', 'YMO', 'YWAP', 'Kidz'].map(code => ({ code, display_name: code })), members: [], services: [], attendance: [], giving: [{ id, service_id: null, giving_date: '2026-01-01', member_id: null, giving_type: 'Tithe', giving_method: null, amount: 12.34, created_at: stamp, updated_at: stamp }] });
function serviceBackup(time: unknown) {
    return { ...backup(), services: [{ id, service_date: '2026-01-01', service_time: time, created_at: stamp }] };
}
it.each(['00:00:00', '08:00:00', '13:30:00', '23:59:00'])('accepts canonical service time %s', time => {
    expect(parseBackup(JSON.stringify(serviceBackup(time))).services[0].service_time).toBe(time);
});
it.each(['8:00 AM', '8:00', '08:00', '24:00:00', '13:30:30', '25:00:00', '08:60:00', '08:00:00.0', '08:00:00Z', ' 08:00:00', '08:00:00 ', '08:00:00\n', '', null, 800])('rejects noncanonical service time %s', time => {
    expect(() => parseBackup(JSON.stringify(serviceBackup(time)))).toThrow(/services\[1\]\.service_time/);
});
it.each(['12.34', '12.3', '12.00'])('accepts original valid money token %s', token => { expect(parseBackup(JSON.stringify(backup()).replace('"amount":12.34', `"amount":${token}`)).giving[0].amount).toBe(Number(token)); });
it.each(['12.345', '12.340', '0.001', '-1', 'null', '"12.34"', '1e2', '1e100', '10000000000'])('rejects invalid original amount %s before JSON normalization', token => { expect(() => parseBackup(JSON.stringify(backup()).replace('"amount":12.34', `"amount":${token}`))).toThrow(/giving\[1\]\.amount/); });
it.each(['2026-02-30T12:00:00Z', '2026-13-01T12:00:00Z', '2026-01-01T24:00:00Z', '2026-01-01', 'not-a-date'])('rejects impossible or non-RFC3339 timestamp %s', timestamp => { expect(() => parseBackup(JSON.stringify({ ...backup(), exportedAt: timestamp }))).toThrow(/exportedAt/); });
it('does not treat an amount-like string in an address as a JSON field', () => { const b = backup(); b.church.address = 'Office note: "amount":12.345'; expect(parseBackup(JSON.stringify(b)).church.address).toBe(b.church.address); });
it('rejects duplicate JSON fields and structural type coercion', () => { expect(() => parseBackup(JSON.stringify(backup()).replace('"version":1', '"version":1,"version":2'))).toThrow(); expect(() => parseBackup(JSON.stringify({ ...backup(), version: '1' }))).toThrow(/version/); });
