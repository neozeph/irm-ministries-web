import type { Member } from "../types";
import type { MemberDraft } from "../memberValidation";
export interface MemberRepository {
  page?(filters: {
    search: string;
    group: string;
    status: string;
    page: number;
    size: number;
  }): Promise<{ rows: Member[]; total: number; page: number }>;
  remove?(id: string, revision?: string): Promise<void> | void;
  get?(id: string): Promise<Member | null> | Member | null;
  list(): Promise<Member[]> | Member[];
  save(
    draft: MemberDraft,
    id?: string,
    revision?: string,
  ): Promise<Member> | Member;
  setStatus(
    id: string,
    status: Member["status"],
    revision?: string,
  ): Promise<Member> | Member;
}
