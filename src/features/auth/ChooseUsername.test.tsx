import { expect, it, vi } from 'vitest';
import { render, screen } from '../../test/render';
import { ChooseUsername } from './ChooseUsername';
import { getSupabase } from '../../services/supabase';

vi.mock('../../services/supabase', () => {
  const client = { rpc: vi.fn() };
  return { getSupabase: () => client };
});

it('shows an existing username instead of offering to choose another one', async () => {
  vi.mocked(getSupabase().rpc).mockResolvedValue({ data: 'admin-test', error: null } as never);
  render(<ChooseUsername />);
  expect(await screen.findByLabelText('Your username: admin-test')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Choose my username' })).not.toBeInTheDocument();
});

it('offers username setup when the account has not chosen one', async () => {
  vi.mocked(getSupabase().rpc).mockResolvedValue({ data: 'Username not set', error: null } as never);
  render(<ChooseUsername />);
  const button = await screen.findByRole('button', { name: 'Choose my username' });
  await vi.waitFor(() => expect(button).toBeEnabled());
});
