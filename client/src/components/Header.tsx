import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const navCls = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm font-semibold transition ${isActive ? 'bg-white/15 text-white' : 'text-white/80 hover:text-white'}`;

export function Header() {
  const { user, username, ready, enabled, signOut } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-[1100] flex h-14 items-center justify-between gap-2 bg-illini-blue px-3 text-white sm:px-4">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded focus:bg-white focus:px-3 focus:py-1 focus:text-illini-blue">
        Skip to content
      </a>
      <Link to="/" className="flex items-center gap-2 font-bold tracking-tight">
        <img src="/favicon.svg" alt="" className="size-7" />
        <span className="text-lg">
          Illinois <span className="text-illini-orange">Spaces</span>
        </span>
      </Link>
      <nav aria-label="Main" className="flex items-center gap-1">
        <NavLink to="/" end className={navCls}>
          Explore
        </NavLink>
        {ready && enabled && user && (
          <>
            <NavLink to="/me" className={navCls}>
              My reviews
            </NavLink>
            <span className="hidden px-2 text-sm text-white/70 sm:inline" title={user.email}>
              @{username}
            </span>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                toast('You’re logged out.');
                navigate('/');
              }}
              className="rounded-lg px-3 py-1.5 text-sm font-semibold text-white/80 hover:text-white"
            >
              Log out
            </button>
          </>
        )}
        {ready && enabled && !user && (
          <>
            <NavLink to="/login" className={navCls}>
              Log in
            </NavLink>
            <Link to="/signup" className="rounded-lg bg-illini-orange px-3 py-1.5 text-sm font-semibold text-white hover:bg-illini-orange-dark">
              Sign up
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
