import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, X, CheckCheck, MapPin, IndianRupee, Flame, BellRing, Briefcase } from 'lucide-react';
import { useWorker } from '../../context/WorkerContext';
import { notificationService } from '../../services/notificationService';
import { localizeText } from '../../utils/localize';

export default function NotificationDrawer({ isOpen, onClose }) {
  const navigate = useNavigate();
  const {
    language,
    notifications,
    unreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead
  } = useWorker();
  const isHi = language === 'hi-IN';

  const [browserPerm, setBrowserPerm] = useState(() => notificationService.getPermission());

  if (!isOpen) return null;

  const handleEnableBrowserAlerts = async () => {
    const perm = await notificationService.requestPermission();
    setBrowserPerm(perm);
  };

  const handleOpenJob = async (notif) => {
    if (!notif.read) {
      await markNotificationAsRead(notif._id);
    }
    onClose();
    navigate(`/jobs/${notif.jobId}`);
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-brandSurface w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 shadow-card border border-brandBorder space-y-4 max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-brandCharcoal font-hindi">
                {isHi ? 'काम के नोटिफिकेशन' : 'Job Notifications'}
              </h3>
              <p className="text-[11px] text-brandMuted">
                {isHi
                  ? `${unreadNotificationCount} नए अलर्ट`
                  : `${unreadNotificationCount} unread alerts`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {unreadNotificationCount > 0 && (
              <button
                type="button"
                onClick={markAllNotificationsAsRead}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{isHi ? 'सभी पढ़ें' : 'Mark all read'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-brandMuted hover:text-brandCharcoal rounded-full"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Browser Push Permission Prompt */}
        {browserPerm === 'default' && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-emerald-700 shrink-0" />
              <p className="text-[11px] font-semibold text-emerald-900 leading-snug">
                {isHi
                  ? 'ब्राउज़र अलर्ट चालू करें ताकि नया काम आते ही तुरंत सूचना मिले।'
                  : 'Enable browser alerts to get instant popups when matching jobs are posted.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleEnableBrowserAlerts}
              className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0 active:scale-95"
            >
              {isHi ? 'चालू करें' : 'Enable'}
            </button>
          </div>
        )}

        {/* Notifications List */}
        <div className="overflow-y-auto space-y-2.5 flex-1 pr-0.5">
          {notifications.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-brandBg border border-brandBorder flex items-center justify-center mx-auto text-brandMuted">
                <Briefcase className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-brandCharcoal">
                {isHi ? 'अभी कोई नया अलर्ट नहीं है' : 'No job alerts yet'}
              </p>
              <p className="text-[11px] text-brandMuted max-w-xs mx-auto">
                {isHi
                  ? 'जैसे ही कोई ठेकेदार आपके हुनर से जुड़ा काम पोस्ट करेगा, आपको यहाँ तुरंत सूचना मिलेगी।'
                  : 'As soon as a contractor posts a job matching your trade, you will be notified here.'}
              </p>
            </div>
          ) : (
            notifications.map((notif) => (
              <button
                key={notif._id}
                type="button"
                onClick={() => handleOpenJob(notif)}
                className={`w-full text-left p-3.5 rounded-2xl border transition-all active:scale-[0.99] ${
                  notif.read
                    ? 'bg-brandBg/50 border-brandBorder/70'
                    : 'bg-primary/5 border-primary/40 shadow-2xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      {!notif.read && (
                        <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                      )}
                      {notif.isUrgent && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-100 text-amber-800">
                          <Flame className="w-2.5 h-2.5" />
                          {isHi ? 'तत्काल' : 'IMMEDIATE'}
                        </span>
                      )}
                      <span className="text-[10px] font-bold text-secondary uppercase tracking-wider truncate">
                        {localizeText(notif.skillLabel || notif.skill, isHi)}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-brandCharcoal font-hindi truncate">
                      {localizeText(notif.jobTitle, isHi)}
                    </h4>
                    <p className="text-[11px] text-brandMuted flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-primary shrink-0" />
                      <span>{notif.location || notif.city}</span>
                      <span>•</span>
                      <span className="truncate">{notif.contractorName}</span>
                    </p>
                  </div>

                  <div className="text-right shrink-0 bg-brandAccent/40 border border-brandAccent px-2 py-1 rounded-xl">
                    <span className="text-xs font-extrabold text-primary-dark flex items-center justify-end">
                      <IndianRupee className="w-3 h-3" />
                      {notif.dailyWage}
                    </span>
                    <span className="text-[9px] text-brandMuted block">
                      {isHi ? '/ दिन' : '/ day'}
                    </span>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
