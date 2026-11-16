export interface ServiceDraft {
  date: string;
  time: string;
}
export class ServiceRequestError extends Error {}
export interface ChurchService extends ServiceDraft {
  id: string;
  createdAt: string;
  presentCount: number;
}
export interface ServiceAttendance {
  id: string;
  serviceId: string;
  memberId: string;
  isPresent: boolean;
  updatedAt: string;
}
export interface AttendanceRepository {
  page?(
    page: number,
    size: number,
    range?: { from: string; to: string },
  ): Promise<{
    rows: ChurchService[];
    total: number;
    page: number;
    memberTotal: number;
  }>;
  listServices(): Promise<ChurchService[]>;
  getService(id: string): Promise<ChurchService | null>;
  createService(draft: ServiceDraft): Promise<ChurchService>;
  listAttendance(serviceId: string): Promise<ServiceAttendance[]>;
  setPresent(
    serviceId: string,
    memberId: string,
    isPresent: boolean,
  ): Promise<ServiceAttendance>;
}
export function validateService(draft: ServiceDraft) {
  const parsed = new Date(draft.date + "T00:00:00Z");
  return {
    ...(!/^\d{4}-\d{2}-\d{2}$/.test(draft.date) ||
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== draft.date
      ? { date: "Choose a valid service date." }
      : {}),
    ...(!/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time)
      ? { time: "Choose a valid service time." }
      : {}),
  };
}
