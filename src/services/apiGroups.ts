import {getSupabase} from './supabase';
import {categories} from '../features/members/types';
import type {GroupSummary} from '../features/groups/types';
export async function loadGroupSummary():Promise<GroupSummary[]> {
  const result=await getSupabase().rpc('member_group_summary');
  const rows=result.data as unknown as GroupSummary[];
  if(result.error || !Array.isArray(rows) || rows.length!==categories.length || categories.some((category,index)=>{
    const row=rows[index];
    return !row || row.category!==category || !Number.isSafeInteger(row.total) || row.total<0
      || !Number.isSafeInteger(row.active) || row.active<0 || row.active>row.total
      || !Array.isArray(row.sample) || row.sample.length!==Math.min(row.total,4)
      || row.sample.some(member=>!member || typeof member.id!=='string' || !member.id
        || typeof member.name!=='string' || !member.name || member.category!==category);
  })) throw new Error('Membership groups could not be loaded.');
  return rows;
}
