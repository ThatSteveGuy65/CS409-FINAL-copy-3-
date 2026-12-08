import { createClient } from '@supabase/supabase-js';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { seedLocations } from './data/locations.js';
import { createMemoryRepo } from './repositories/memoryRepo.js';
import { createSupabaseRepo } from './repositories/supabaseRepo.js';
import { createScheduleStore } from './services/schedules.js';

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PORT = 4000, CORS_ORIGINS = '' } = process.env;

let repo;
let verifyToken;
let getSchedules;

if (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  repo = createSupabaseRepo(supabase);
  getSchedules = createScheduleStore(supabase);
  verifyToken = async (token) => {
    const { data, error } = await supabase.auth.getUser(token);
    return error || !data.user ? null : { id: data.user.id, email: data.user.email };
  };
} else {
  console.warn(
    '⚠  SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set — serving seed data from memory.\n' +
      '   Browsing works; logging in and reviews need Supabase (see README).',
  );
  repo = createMemoryRepo({ locations: seedLocations });
  verifyToken = async () => null;
}

const clientDir = process.env.SERVE_CLIENT === 'true'
  ? fileURLToPath(new URL('../../client/dist/', import.meta.url))
  : undefined;
if (clientDir && !existsSync(`${clientDir}/index.html`)) {
  throw new Error('Frontend build missing. Run npm run build before starting with SERVE_CLIENT=true.');
}

const app = createApp({
  repo,
  verifyToken,
  getSchedules,
  clientDir,
  corsOrigins: CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean),
});

app.listen(PORT, () => console.log(`Illinois Spaces API on http://localhost:${PORT} (${repo.kind} store)`));
