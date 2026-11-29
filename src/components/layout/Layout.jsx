import React from 'react';
import Header from './Header';
import BottomNav from './BottomNav';

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-brandBg text-brandCharcoal flex flex-col font-sans selection:bg-brandAccent selection:text-primary-dark">
      {/* Sticky App Header */}
      <Header />

      {/* Main Content Area: Centered container restricted to optimal mobile / tablet width */}
      <main className="flex-1 max-w-md w-full mx-auto pb-24 px-4 pt-4">
        {children}
      </main>

      {/* Mobile Fixed Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
