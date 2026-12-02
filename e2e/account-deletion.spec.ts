import {test,expect} from './fixtures';
for(const width of [390,1440]) test('036 operator confirms account deletion at '+width+'px',async({page,api})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/admin/users');
 const target=page.getByRole('row').filter({hasText:'Fictional Blair'});
 await target.getByRole('button',{name:'Delete account',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Confirm delete',exact:true});
 await expect(dialog.getByRole('button',{name:'Delete account',exact:true})).toBeDisabled();
 await dialog.getByRole('button',{name:'Back',exact:true}).click();expect(api.commands).toEqual([]);
 await target.getByRole('button',{name:'Delete account',exact:true}).click();
 await dialog.getByLabel('Deletion reason',{exact:true}).fill('Remove staging test account');
 await dialog.getByLabel('Type DELETE ACCOUNT to confirm',{exact:true}).fill('DELETE ACCOUNT');
 await page.screenshot({path:'test-results/account-delete-'+width+'.png',fullPage:true});
 await dialog.getByRole('button',{name:'Delete account',exact:true}).click();
 await expect(dialog).toHaveCount(0);await expect(target).toHaveCount(0);
 expect(api.commands).toHaveLength(1);expect(api.commands[0]).toMatchObject({command:'delete',confirmation:'DELETE ACCOUNT',reason:'Remove staging test account'});
 await expect(page.getByText('Administrator account deleted.',{exact:true})).toBeVisible();
});
test('036 ordinary administrator cannot offer deletion',async({page,api})=>{
 api.operator=false;await page.goto('/admin/users');await expect(page.getByRole('row').filter({hasText:'Fictional Blair'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Delete account',exact:true})).toHaveCount(0);
});
