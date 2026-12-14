import { supabase } from './client';

export type Profile = { id: string; display_name: string };

export async function loadProfile(id: string): Promise<Profile | null> {
  if (!supabase) throw new Error('Account service is unavailable.');
  const { data, error } = await supabase.from('profiles')
    .select('id,display_name').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveProfile(id: string, displayName: string): Promise<void> {
  if (!supabase) throw new Error('Account service is unavailable.');
  const { error } = await supabase.from('profiles')
    .upsert({ id, display_name: displayName }, { onConflict: 'id' });
  if (error) throw error;
}
