import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Lock, LogIn, LogOut, Menu, Shield, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { CreatorAvatar } from './CreatorAvatar.tsx';
import { BrandLogo } from './BrandLogo.tsx';

export function Navbar() {
  const { firebaseUser, profile, loading, signingIn, isAdmin, signIn, signOut } = useAuth();
  const { showToast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSignIn = async () => {
    try {
      await signIn();
      showToast('Signed in to MEDIA CLUB Collection.');
    } catch (error) {
      console.error(error);
      showToast('Sign-in was cancelled or blocked by your browser.', 'error');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setMenuOpen(false);
    showToast('Signed out.');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-[13px] font-medium tracking-wide transition-all px-3 py-1.5 rounded-full ${
      isActive
        ? 'text-white bg-[#FFF6F7]/16 border border-[#FFF6F7]/24 shadow-[0_6px_16px_-4px_rgba(10,0,2,0.7),inset_0_1px_0_rgba(255,255,255,0.28)]'
        : 'text-[#FFF6F7]/75 border border-transparent hover:text-white hover:bg-[#FFF6F7]/[0.08]'
    }`;

  return (
    <header
      className={`${
        isHome ? 'fixed inset-x-0 top-0' : 'sticky top-0'
      } z-40 px-4 sm:px-6 pt-3 pointer-events-none`}
    >
      <div className="pointer-events-auto max-w-6xl mx-auto h-14 px-4 sm:px-5 rounded-full glass-nav flex items-center justify-between gap-4">
        <Link
          to="/"
          aria-label="MEDIA CLUB Collection Home"
          className="flex items-center gap-2.5 text-[#F3EFE6] whitespace-nowrap shrink-0"
        >
          <BrandLogo size="sm" variant="white-on-black" />
          <span className="hidden sm:inline text-[11px] font-mono tracking-[0.18em] uppercase text-[#FF6B73] border-l border-[#FFF6F7]/20 pl-2.5">
            Collection
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-1.5" aria-label="Primary navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/works" className={navLinkClass}>
            Explore Works
          </NavLink>
          <NavLink to="/events" className={navLinkClass}>
            Events
          </NavLink>
          <NavLink to="/team" className={navLinkClass}>
            Creators
          </NavLink>
          <NavLink to="/vault" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#FF4D57]" />
              <span>Club Vault</span>
            </span>
          </NavLink>
          <NavLink to="/submit" className={navLinkClass}>
            Submit Work
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Panel
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {loading ? (
            <div className="w-20 h-8 rounded-lg bg-[#F3EFE6]/[0.08] animate-pulse" />
          ) : profile ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full border border-[#FFF6F7]/20 bg-[#FFF6F7]/[0.08] hover:bg-[#FFF6F7]/[0.14] shadow-[0_6px_16px_-4px_rgba(12,0,2,0.65)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CreatorAvatar name={profile.name} avatarUrl={profile.avatarUrl} size="sm" />
                <span className="hidden sm:inline text-xs font-medium text-[#FFF6F7] max-w-[120px] truncate">
                  {profile.name}
                </span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2.5 w-64 studio-surface glass-card-3d rounded-2xl p-3">
                  <div className="px-2.5 py-2 border-b border-[#FFF6F7]/14">
                    <p className="text-sm font-semibold text-[#FFF6F7] truncate">{profile.name}</p>
                    <p className="text-xs text-[#DFB4BA] truncate mt-0.5">{profile.email}</p>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#F6DFA2] font-medium mt-1.5">
                      {profile.isPrimaryManager
                        ? 'MAIN ADMIN'
                        : profile.role === 'admin'
                          ? 'ADMIN'
                          : profile.role === 'coordinator'
                            ? 'COORDINATOR'
                            : 'MEMBER'}
                    </p>
                    {profile.clubTitle && (
                      <p className="text-[10px] font-mono uppercase tracking-wider text-[#FF6B73] truncate mt-0.5">
                        {profile.clubTitle}
                      </p>
                    )}
                  </div>
                  <div className="pt-2 flex flex-col gap-1">
                    <Link
                      to={`/team/${profile.id}`}
                      className="flex items-center gap-2.5 px-2.5 py-2 text-sm text-[#FFF6F7]/85 hover:text-white hover:bg-[#FFF6F7]/[0.08] rounded-xl transition-colors"
                    >
                      <User className="w-4 h-4 text-[#DFB4BA]" />
                      <span>My Portfolio</span>
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-2.5 px-2.5 py-2 text-sm text-[#FFF6F7]/85 hover:text-white hover:bg-[#FFF6F7]/[0.08] rounded-xl transition-colors"
                      >
                        <Shield className="w-4 h-4 text-[#FF6B73]" />
                        <span>Admin Dashboard</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex items-center gap-2.5 px-2.5 py-2 text-sm text-[#DFB4BA] hover:text-white hover:bg-[#FFF6F7]/[0.08] rounded-xl transition-colors text-left cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : firebaseUser ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full glass-cta-frost text-[#FFF6F7] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              title={firebaseUser.email ?? 'Signed in without club role'}
            >
              <LogOut className="w-3.5 h-3.5 text-[#FF6B73]" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full glass-cta-crimson disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{signingIn ? 'Signing in...' : 'Sign In'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-1.5 rounded-full border border-[#FFF6F7]/20 bg-[#FFF6F7]/[0.06] text-[#FFF6F7] hover:bg-[#FFF6F7]/[0.14] transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          className="pointer-events-auto lg:hidden mt-2 max-w-6xl mx-auto rounded-2xl studio-surface glass-card-3d px-5 py-4 flex flex-col gap-2"
          aria-label="Mobile navigation"
        >
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/works" className={navLinkClass}>
            Explore Works
          </NavLink>
          <NavLink to="/events" className={navLinkClass}>
            Events
          </NavLink>
          <NavLink to="/team" className={navLinkClass}>
            Creators
          </NavLink>
          <NavLink to="/vault" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#FF5E67]" />
              <span>Club Vault</span>
            </span>
          </NavLink>
          <NavLink to="/submit" className={navLinkClass}>
            Submit Work
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Panel
            </NavLink>
          )}
        </nav>
      )}
    </header>
  );
}
