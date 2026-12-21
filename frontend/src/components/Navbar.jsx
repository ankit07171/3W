import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useRewards } from '../context/RewardsContext';
import useTheme from '../hooks/useTheme';
import Avatar from './Avatar';
import { MoonIcon, StarIcon, SunIcon } from './Icons';

export default function Navbar() {
  const { user } = useAuth();
  const { rewards } = useRewards();
  const [theme, toggleTheme] = useTheme();
  const pct = rewards ? Math.round((rewards.points / rewards.maxPoints) * 100) : 0;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="page-title">Social</Link>

        <div className="nav-actions">
          {user && (
            <span className="chip" title="Points earned today">
              <b>{rewards?.points ?? 0}</b>
              <span className="chip-star"><StarIcon filled width={16} height={16} /></span>
            </span>
          )}
          <button className="icon-btn moon" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
            {theme === 'dark' ? <MoonIcon width={26} height={26} /> : <SunIcon width={26} height={26} />}
          </button>

          {user ? (
            <span className="ring" style={{ '--p': `${pct}%` }} title={`${user.username} - ${pct}% of today's rewards`}>
              <Avatar name={user.username} size={44} />
              <span className="ring-badge">{pct}%</span>
            </span>
          ) : (
            <>
              <Link className="btn btn-ghost" to="/login">Log in</Link>
              <Link className="btn btn-primary" to="/signup">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
