// Upserts the seed study locations into Supabase. Run after supabase/schema.sql.
import { createClient } from '@supabase/supabase-js';
import { seedLocations } from '../src/data/locations.js';

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env first.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { error } = await supabase.from('locations').upsert(seedLocations, { onConflict: 'id' });
if (error) {
  console.error('Seeding failed:', error.message);
  process.exit(1);
}
console.log(`Seeded ${seedLocations.length} study locations.`);
