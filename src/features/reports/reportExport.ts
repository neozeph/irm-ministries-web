import type { AnalyticsRepository } from "./analyticsTypes";

/** The on-screen ranking is paged; a report must contain every attendee. */
export async function loadReportExport(repository: AnalyticsRepository, month: string, allowed: () => boolean) {
  if (!allowed()) return;
  const first = await repository.report(month, 1);
  if (!allowed()) return;
  const attendees = [...first.topAttendees];
  for (let page = 2; attendees.length < first.attendeeTotal; page++) {
    if (!first.topAttendees.length) throw new Error("Report ranking unavailable.");
    const next = await repository.report(month, page);
    if (!allowed()) return;
    if (next.attendeeTotal !== first.attendeeTotal || next.attendeePage !== page || !next.topAttendees.length)
      throw new Error("Report changed while exporting. Refresh and retry.");
    attendees.push(...next.topAttendees);
  }
  if (attendees.length !== first.attendeeTotal || new Set(attendees.map(member => member.id)).size !== attendees.length)
    throw new Error("Report ranking changed. Refresh and retry.");
  return { ...first, topAttendees: attendees };
}
