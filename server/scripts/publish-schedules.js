import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';

const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--dry-run')) throw new Error('Supported option: --dry-run');
const payload = JSON.parse(await readFile(new URL('../src/data/schedules.json', import.meta.url), 'utf8'));
if (payload.version !== 1 || !payload.locations || !payload.classes?.subjects || !payload.generatedAt) {
  throw new Error('Run the schedule importer successfully before publishing.');
}
if (Date.now() - Date.parse(payload.generatedAt) > 3 * 86400000) throw new Error('Import fresh hours before publishing.');
const rooms = Object.values(payload.locations).reduce((sum, l) => sum + (l.rooms?.length ?? 0), 0);
console.log(`Schedule snapshot: ${Object.keys(payload.locations).length} locations, ${rooms} rooms, ${payload.classes.subjects} subjects.`);
if (args.includes('--dry-run')) {
  console.log('Dry run: no database changes.');
} else {
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error('Server Supabase configuration is missing.');
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await supabase.from('schedule_snapshots').upsert({ id: 'campus', payload, updated_at: new Date().toISOString() });
  if (error) throw new Error(`Schedule upload failed (${error.code}). Apply supabase/schedules.sql first. Existing data was not replaced.`);
  console.log('Published schedule snapshot. API caches refresh within five minutes.');
}
