import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
    setMenuOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
      scrolled
        ? 'bg-cream-200/95 backdrop-blur-sm border-b border-cream-400 shadow-sm'
        : 'bg-cream-200 border-b border-cream-400'
    }`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <img
              src="/logo.png"
              alt="SplitFare"
              className="h-8 w-8 object-contain flex-shrink-0"
            />
            <span className="font-bold text-ink-900 text-base tracking-tight">SplitFare</span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden md:flex items-center gap-1">
            {isAuthenticated && (
              <>
                <Link
                  to="/dashboard"
                  className={`text-sm font-medium px-3 py-1.5 rounded-md transition-colors ${
                    isActive('/dashboard')
                      ? 'bg-cream-300 text-ink-900'
                      : 'text-ink-500 hover:text-ink-900 hover:bg-cream-300'
                  }`}
                >
                  Live Board
                </Link>
                <Link
                  to="/post-ride"
                  className={`text-sm font-medium px-3 py-1.5 rounded-md transition-colors ${
                    isActive('/post-ride')
                      ? 'bg-cream-300 text-ink-900'
                      : 'text-ink-500 hover:text-ink-900 hover:bg-cream-300'
                  }`}
                >
                  Post a Ride
                </Link>
              </>
            )}
          </div>

          {/* Auth area */}
          <div className="hidden md:flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <span className="text-sm text-ink-500 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-success inline-block" />
                  {user?.name?.split(' ')[0]}
                </span>
                <button onClick={handleLogout} className="btn-secondary text-xs py-1.5 px-3">
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost text-xs">Sign in</Link>
                <Link to="/register" className="btn-primary text-xs py-1.5 px-4">Get started</Link>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-1.5 text-ink-500 hover:text-ink-900 hover:bg-cream-300 rounded-md transition-colors"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen
                ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              }
            </svg>
          </button>
        </div>

        {/* Mobile dropdown */}
        {menuOpen && (
          <div className="md:hidden border-t border-cream-400 py-3 flex flex-col gap-1 animate-fade-in">
            {isAuthenticated ? (
              <>
                <div className="px-3 py-2 text-xs text-ink-500 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-success" />
                  Signed in as {user?.name}
                </div>
                <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="text-sm text-ink-700 px-3 py-2 rounded-md hover:bg-cream-300 transition-colors">Live Board</Link>
                <Link to="/post-ride" onClick={() => setMenuOpen(false)} className="text-sm text-ink-700 px-3 py-2 rounded-md hover:bg-cream-300 transition-colors">Post a Ride</Link>
                <button onClick={handleLogout} className="text-sm text-danger text-left px-3 py-2 rounded-md hover:bg-cream-300 transition-colors">Sign out</button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)} className="text-sm text-ink-700 px-3 py-2 rounded-md hover:bg-cream-300 transition-colors">Sign in</Link>
                <Link to="/register" onClick={() => setMenuOpen(false)} className="btn-primary text-sm mx-3 mt-1 justify-center">Get started</Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
