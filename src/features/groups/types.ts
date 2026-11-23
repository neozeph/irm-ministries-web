import type {Category,Member} from '../members/types';
export interface GroupSummary {
  category: Category;
  total: number;
  active: number;
  sample: Pick<Member,'id'|'name'|'category'>[];
}
