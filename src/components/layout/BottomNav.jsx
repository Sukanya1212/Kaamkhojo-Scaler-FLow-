import React, { useEffect, useReducer } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Briefcase, User, HardHat, FileText, Users, PlusCircle } from 'lucide-react';
import { useWorker } from '../../context/WorkerContext';
import { APPLICATIONS_UPDATED_EVENT, contractorService } from '../../services/contractorService';

export default function BottomNav() {
  const location = useLocation();
  const { applications, language, appMode, profile } = useWorker();
  const isHi = language === 'hi-IN';
  const isContractor = appMode === 'contractor' || location.pathname.startsWith('/contractor');

  // Redraw the badge when new applications arrive
  const [, refreshBadge] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    window.addEventListener(APPLICATIONS_UPDATED_EVENT, refreshBadge);
    return () => window.removeEventListener(APPLICATIONS_UPDATED_EVENT, refreshBadge);
  }, []);

  // Contractor pending applications count for notification badge
  const pendingContractorApps = isContractor
    ? (contractorService.getReceivedApplications() || []).filter(a => a.status === 'Pending').length
    : 0;

  const contractorProfile = isContractor ? contractorService.getContractorProfile() : null;

  // Contractor-specific nav items
  const contractorNavItems = [
    {
      to: '/contractor',
      label: isHi ? 'डैशबोर्ड' : 'Dashboard',
      icon: Home
    },
    {
      to: '/contractor/my-jobs',
      label: isHi ? 'मेरी पोस्ट' : 'My Jobs',
      icon: Briefcase
    },
    {
      to: '/contractor/create-job',
      label: isHi ? 'जॉब पोस्ट' : 'Post Job',
      icon: PlusCircle
    },
    {
      to: '/contractor/applications',
      label: isHi ? 'आवेदन' : 'Applications',
      icon: Users,
      badge: pendingContractorApps > 0 ? pendingContractorApps : null
    },
    {
      to: '/contractor/profile',
      label: contractorProfile?.name ? contractorProfile.name.trim().split(' ')[0] : (isHi ? 'प्रोफ़ाइल' : 'Profile'),
      icon: User,
      isAvatar: Boolean(contractorProfile?.name),
      avatarChar: contractorProfile?.name ? contractorProfile.name.trim().charAt(0) : null
    }
  ];

  // Worker nav items
  const workerNavItems = [
    {
      to: '/',
      label: isHi ? 'होम' : 'Home',
      icon: Home
    },
    {
      to: '/my-applications',
      label: isHi ? 'मेरे आवेदन' : 'My Applications',
      icon: Briefcase,
      badge: applications.length > 0 ? applications.length : null
    },
    {
      to: '/profile',
      label: profile?.name ? profile.name.trim().split(' ')[0] : (isHi ? 'प्रोफ़ाइल' : 'Profile'),
      icon: User,
      isAvatar: Boolean(profile?.name),
      avatarChar: profile?.name ? profile.name.trim().charAt(0) : null
    }
  ];

  const items = isContractor ? contractorNavItems : workerNavItems;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-brandSurface/95 backdrop-blur-md border-t border-brandBorder shadow-subtle safe-bottom">
      <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-around relative">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/contractor' || item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center flex-1 py-1 transition-colors relative ${
                  isActive
                    ? 'text-primary font-semibold'
                    : 'text-brandMuted hover:text-brandCharcoal font-medium'
                }`
              }
            >
              <div className="relative">
                {item.isAvatar ? (
                  <div className="w-5 h-5 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center leading-none shadow-xs">
                    {item.avatarChar}
                  </div>
                ) : (
                  <Icon className="w-5 h-5 stroke-[2.2]" />
                )}
                {item.badge && (
                  <span className="absolute -top-1.5 -right-2.5 bg-primary text-white text-[10px] font-bold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] mt-1 leading-tight tracking-tight text-center">
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
