import { Link, Route, Routes } from 'react-router-dom';
import BottomNav from './components/BottomNav';
import Navbar from './components/Navbar';
import { useAuth } from './context/AuthContext';
import { RewardsProvider } from './context/RewardsContext';
import AuthPage from './pages/AuthPage';
import Feed from './pages/Feed';

function NotFound() {
  return (
    <div className="card empty">
      <h2>Page not found</h2>
      <p>The page you're looking for doesn't exist.</p>
      <Link className="btn btn-primary" to="/">Back to the feed</Link>
    </div>
  );
}

export default function App() {
  const { ready } = useAuth();

  return (
    <RewardsProvider>
      <Navbar />
      <main className="container">
        {!ready ? (
          <p className="notice">Loading...</p>
        ) : (
          <Routes>
            <Route path="/" element={<Feed />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        )}
      </main>
      <BottomNav />
    </RewardsProvider>
  );
}
