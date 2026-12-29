'use client';

import React, { useState } from 'react';
import { Menu, X, GraduationCap } from 'lucide-react';

export default function Navbar({
  activeTab,
  setActiveTab,
  onOpenAuth,
  onSignOut,
  user,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isStudent = user?.role === 'student';

  const navItems = user
    ? [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'classroom', label: 'Classroom' },
        ...(isStudent ? [{ id: 'tutors', label: 'Find tutors' }] : []),
      ]
    : [
        { id: 'home', label: 'Home' },
        { id: 'tutors', label: 'Tutors' },
        { id: 'about', label: 'About' },
      ];

  const handlePricingClick = () => {
    setActiveTab('home');
    window.setTimeout(() => {
      document.getElementById('pricing-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E6E0D6]">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-8 h-16">
          {/* Zone 1: Clean single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab(user ? 'dashboard' : 'home')}
            className="flex items-center gap-2.5 text-[#0A1428] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E05A47] rounded-md"
          >
            <span className="w-8 h-8 rounded-lg bg-[#E05A47] flex items-center justify-center text-white">
              <GraduationCap className="w-4.5 h-4.5" />
            </span>
            <span className="font-bold text-xl tracking-tight">Astegni</span>
          </button>

          {/* Zone 2: Public links when signed out, workspace links only when signed in */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-[#0A1428] text-[#0A1428] font-semibold'
                      : 'border-transparent text-[#64748B] hover:text-[#0A1428]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            {!user && (
              <button
                type="button"
                onClick={handlePricingClick}
                className="py-1 border-b-2 border-transparent text-[#64748B] hover:text-[#0A1428] transition-colors whitespace-nowrap shrink-0"
              >
                Pricing
              </button>
            )}
          </nav>

          {/* Zone 3: Account action */}
          <div className="hidden md:flex items-center gap-4 shrink-0">
            {user ? (
              <>
                <span className="text-sm text-[#475569] max-w-[180px] truncate">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#D8D1C6] text-[#0A1428] hover:border-[#0A1428] transition-colors whitespace-nowrap shrink-0"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signin')}
                  className="text-sm font-medium text-[#475569] hover:text-[#0A1428] transition-colors whitespace-nowrap shrink-0"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#0A1428] text-white hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0"
                >
                  Get started
                </button>
              </>
            )}
          </div>

          {/* Mobile Hamburger Toggle */}
          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-[#0A1428] hover:bg-[#F1ECE3] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden pb-4 pt-2 border-t border-[#E6E0D6] flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full py-2.5 px-3 rounded-lg text-left text-sm font-medium ${
                  activeTab === item.id
                    ? 'bg-[#F1ECE3] text-[#0A1428] font-semibold'
                    : 'text-[#475569] hover:bg-[#F4F0E8]'
                }`}
              >
                {item.label}
              </button>
            ))}
            {!user && (
              <button
                type="button"
                onClick={handlePricingClick}
                className="w-full py-2.5 px-3 rounded-lg text-left text-sm font-medium text-[#475569] hover:bg-[#F4F0E8]"
              >
                Pricing
              </button>
            )}

            <div className="pt-3 mt-2 border-t border-[#E6E0D6] flex flex-col gap-2">
              {user ? (
                <>
                  <p className="px-3 text-xs text-[#64748B] truncate">{user.name}</p>
                  <button
                    type="button"
                    onClick={() => {
                      onSignOut();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full py-2.5 rounded-lg text-sm font-semibold border border-[#D8D1C6] text-[#0A1428]"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAuth('signin');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full py-2.5 rounded-lg text-sm font-semibold border border-[#D8D1C6] text-[#0A1428]"
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAuth('register');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full py-2.5 rounded-lg text-sm font-semibold bg-[#0A1428] text-white"
                  >
                    Get started
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}