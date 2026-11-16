import { attendanceDemoRepository } from "./attendance.store";
export async function loadAttendance() {
  return attendanceDemoRepository.snapshot();
}
