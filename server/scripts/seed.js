// Upserts the seed study locations into Supabase. Run after supabase/schema.sql.
import { createClient } from '@supabase/supabase-js';
import { seedLocations } from '../src/data/locations.js';

// Targeted updates avoid overwriting unrelated location edits. Preview without keys:
// npm run seed -w server -- --dry-run --ids=orange-room,ricker-library
const args = process.argv.slice(2);
const idsArg = args.find((arg) => arg.startsWith('--ids='));
if (args.some((arg) => arg !== '--dry-run' && !arg.startsWith('--ids=')) || args.filter((arg) => arg.startsWith('--ids=')).length > 1) {
  console.error('Usage: seed [--dry-run] [--ids=id1,id2]');
  process.exit(1);
}
const ids = idsArg?.slice('--ids='.length).split(',');
if (ids?.some((id) => !seedLocations.some((row) => row.id === id))) {
  console.error('Unknown or empty location ID; nothing written.');
  process.exit(1);
}
const rows = ids ? seedLocations.filter((row) => ids.includes(row.id)) : seedLocations;
if (args.includes('--dry-run')) {
  console.log(JSON.stringify(rows, null, 2));
  console.log(`Preview only: ${rows.length} location rows; no database writes.`);
  process.exit(0);
}

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env first.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { error } = await supabase.from('locations').upsert(rows, { onConflict: 'id' });
if (error) {
  console.error('Seeding failed:', error.message);
  process.exit(1);
}
console.log(`Seeded ${rows.length} study locations. Reviews and profiles were not modified.`);
