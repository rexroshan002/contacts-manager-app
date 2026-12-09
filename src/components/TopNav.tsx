import React, { useState, useRef, useEffect } from 'react';
import type { User } from 'firebase/auth';
import { LogOut, ChevronDown } from 'lucide-react';
import type { ActiveTab } from '../types/contacts';

interface TopNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  user: User | null;
  claimedUsername: string;
  authReady: boolean;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'explore', label: 'Explore' },
  { id: 'directories', label: 'Directories' },
  { id: 'my-card', label: 'My Card' },
  { id: 'vault', label: 'My Vault' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onSelectTab,
  user,
  claimedUsername,
  authReady,
  authBusy,
  onSignIn,
  onSignOut,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const accountLabel = claimedUsername
    ? `@${claimedUsername}`
    : user?.displayName?.split(' ')[0] || 'Account';

  return (
    <header className="sticky top-0 z-30 bg-[#F8F8F6]/90 backdrop-blur-md border-b border-stone-200/90">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="./"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('explore');
          }}
          className="text-lg font-bold tracking-tight text-stone-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
        >
          Contacts Manager
        </a>

        {/* Zone 2: 4 clean single-line consumer nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`py-1 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  active
                    ? 'text-stone-950 border-stone-950'
                    : 'text-stone-500 border-transparent hover:text-stone-950 hover:border-stone-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0 relative" ref={menuRef}>
          {!authReady ? (
            <span className="text-sm text-stone-400 whitespace-nowrap shrink-0">Connecting...</span>
          ) : user ? (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-stone-900 bg-white border border-stone-200 hover:border-stone-300 active:scale-[0.98] rounded-lg transition-[transform,border-color] duration-150 whitespace-nowrap shrink-0 cursor-pointer max-w-[190px]"
              >
                <span className={`truncate ${claimedUsername ? 'font-mono text-xs' : ''}`}>
                  {accountLabel}
                </span>
                <ChevronDown className="w-4 h-4 text-stone-500 shrink-0" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-60 bg-white border border-stone-200 rounded-xl shadow-lg py-2 z-40 animate-toast-in"
                >
                  <div className="px-4 py-2 border-b border-stone-100">
                    <p className="text-sm font-semibold text-stone-950 truncate">
                      {user.displayName || 'Signed in'}
                    </p>
                    <p className="text-xs text-stone-500 truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onSelectTab('my-card');
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    {claimedUsername ? `Manage @${claimedUsername}` : 'Claim your @username'}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="px-4 py-2 text-sm font-medium text-white bg-stone-950 hover:bg-stone-800 active:scale-[0.98] disabled:opacity-60 rounded-lg transition-[transform,background-color] duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {authBusy ? 'Signing in...' : 'Sign in'}
            </button>
          )}
        </div>
      </div>

      {/* Compact single-row mobile tab bar (stays under 15% mobile viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-stone-200/80 px-2 flex items-center justify-around bg-white"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`py-2.5 px-2 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                active ? 'text-stone-950 border-stone-950' : 'text-stone-500 border-transparent'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
