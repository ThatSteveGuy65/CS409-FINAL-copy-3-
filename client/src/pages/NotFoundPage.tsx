import { Link } from 'react-router-dom';
import { buttonStyles } from '../components/ui';

export function NotFoundPage() {
  return (
    <main id="main" className="mx-auto max-w-md p-8 text-center">
      <p className="text-5xl" aria-hidden>
        🧭
      </p>
      <h1 className="mt-4 text-2xl font-bold text-illini-blue">Page not found</h1>
      <p className="mt-2 text-slate-600">That page doesn’t exist. Let’s get you back to finding a study spot.</p>
      <Link to="/" className={`${buttonStyles.primary} mt-6`}>
        Back to the map
      </Link>
    </main>
  );
}
