import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogInIcon, LogOutIcon, PlusIcon, StarIcon, UserIcon, UsersIcon } from './Icons';

export default function BottomNav() {
  const { user, logout } = useAuth();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const onFeed = pathname === '/';
  const mine = onFeed && new URLSearchParams(search).get('f') === 'mine';

  const goRewards = () => {
    if (!onFeed) navigate('/');
    setTimeout(() => document.getElementById('rewards')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), onFeed ? 0 : 200);
  };

  const compose = () => {
    if (!user) return navigate('/signup');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.getElementById('composer-text')?.focus({ preventScroll: true });
  };

  return (
    <>
      {onFeed && (
        <button className="fab" onClick={compose} aria-label="Create post">
          <PlusIcon width={30} height={30} strokeWidth={2.5} />
        </button>
      )}
      <nav className="bottom-nav" aria-label="Main">
        <Link to="/" className={onFeed && !mine ? 'active' : ''}>
          <UsersIcon width={26} height={26} /> Social
        </Link>
        {user ? (
          <>
            <button onClick={goRewards}><StarIcon width={26} height={26} /> Rewards</button>
            <Link to="/?f=mine" className={mine ? 'active' : ''}><UserIcon width={26} height={26} /> My Posts</Link>
            <button onClick={logout}><LogOutIcon width={26} height={26} /> Log out</button>
          </>
        ) : (
          <>
            <Link to="/login" className={pathname === '/login' ? 'active' : ''}><LogInIcon width={26} height={26} /> Log in</Link>
            <Link to="/signup" className={pathname === '/signup' ? 'active' : ''}><UserIcon width={26} height={26} /> Sign up</Link>
          </>
        )}
      </nav>
    </>
  );
}
