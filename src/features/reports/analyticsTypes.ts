import type { Category, Member } from "../members/types";
export interface ChurchProfile {
  id: boolean;
  church_name: string;
  pastor: string;
  address: string;
  updated_at: string;
}
export interface SeriesValue {
  label: string;
  value: number;
}
export interface ServiceCount {
  id: string;
  date: string;
  time: string;
  count: number;
  records?: number;
}
export interface RankedMember {
  id: string;
  name: string;
  group: Category;
  count: number;
}
export interface ChurchReport {
  month: string;
  church: ChurchProfile;
  totalGiving: number;
  averageAttendance: number;
  newMembers: number;
  servicesHeld: number;
  weeklyGiving: SeriesValue[];
  byType: SeriesValue[];
  byMethod: SeriesValue[];
  services: ServiceCount[];
  topAttendees: RankedMember[];
  attendeeTotal: number;
  attendeePage: number;
}
export interface ChurchDashboard {
  attendanceComparison?: {
    date: string | null;
    previousDate: string | null;
    current: number | null;
    previous: number | null;
    change: number | null;
  };
  givingComparison?: {
    from: string;
    to: string;
    previousFrom: string;
    previousTo: string;
    current: number | null;
    previous: number | null;
    change: number | null;
  };
  date: string;
  church: ChurchProfile;
  members: number;
  activeMembers: number;
  monthlyVisitors: number;
  weekAttendance: number | null;
  latestSunday: (ServiceCount & { records: number }) | null;
  attendanceChange: number | null;
  monthGiving: number;
  lastMonthGiving: number;
  recentMembers: { id: string; name: string; group: Category; status: Member["status"]; date: string }[];
  attendanceTrend: ServiceCount[];
  givingTrend: SeriesValue[];
}
export interface AnalyticsRepository {
  dashboard(): Promise<ChurchDashboard>;
  report(month: string, page?: number): Promise<ChurchReport>;
}
