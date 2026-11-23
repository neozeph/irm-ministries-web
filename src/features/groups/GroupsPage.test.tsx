import {expect,it,vi} from 'vitest';
import {MemoryRouter} from 'react-router-dom';
import {render,screen,within} from '../../test/render';
import {GroupsPage} from './GroupsPage';
import {categories} from '../members/types';
import type {GroupSummary} from './types';
it('shows all approved group summaries without inventing leaders or group CRUD',async()=>{
 const summaries:GroupSummary[]=categories.map(category=>({category,total:category==='YWAP'?2:0,active:category==='YWAP'?1:0,sample:category==='YWAP'?[{id:'one',name:'Test Member',category},{id:'two',name:'Second Member',category}]:[]}));
 const loadGroups=vi.fn(async()=>summaries);
 render(<MemoryRouter><GroupsPage loadGroups={loadGroups}/></MemoryRouter>);
 const group=await screen.findByRole('region',{name:'YWAP'});
 expect(group.querySelector('.group-count')).toHaveClass('group-ywap');
 expect(group.querySelector('.group-color-dot')).toBeNull();
 expect(within(group).getByText('2')).toBeInTheDocument();
 expect(within(group).getByText(/1 active/)).toBeInTheDocument();
 expect(within(group).getByRole('link',{name:'View members'})).toHaveAttribute('href','/admin/members?group=YWAP');
 expect(screen.getByRole('region',{name:'Kidz'})).toHaveTextContent('No members assigned');
 expect(screen.queryByRole('button',{name:'Add group'})).not.toBeInTheDocument();
 expect(loadGroups).toHaveBeenCalledTimes(1);
});
it('shows a safe summary error instead of sample counts',async()=>{
 render(<MemoryRouter><GroupsPage loadGroups={vi.fn(async()=>{throw new Error('private details');})}/></MemoryRouter>);
 expect(await screen.findByText(/Membership groups could not be loaded/)).toBeInTheDocument();
 expect(screen.queryByRole('region',{name:'YWAP'})).not.toBeInTheDocument();
 expect(screen.queryByText('private details')).not.toBeInTheDocument();
 expect(screen.getByRole('button',{name:'Retry'})).toBeInTheDocument();
});
