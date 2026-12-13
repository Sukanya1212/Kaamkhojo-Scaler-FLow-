import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Eye,
  XCircle,
  Phone,
  ArrowRight,
  Inbox
} from 'lucide-react';
import TTSButton from '../components/voice/TTSButton';
import { useWorker } from '../context/WorkerContext';

/**
 * Screen 6: My Applications
 * Shows worker's submitted applications with statuses:
 * - Applied
 * - Viewed
 * - Accepted
 * - Rejected
 * Includes option to listen to application status.
 */
export default function MyApplications() {
  const navigate = useNavigate();
  const { applications, language, syncWithServer } = useWorker();
  const isHi = language === 'hi-IN';

  // Contractors may have accepted or rejected since the last visit
  useEffect(() => {
    syncWithServer();
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Accepted':
        return {
          label: isHi ? 'स्वीकृत (Accepted)' : 'Accepted',
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: CheckCircle2
        };
      case 'Viewed':
        return {
          label: isHi ? 'देखा गया (Viewed)' : 'Viewed',
          color: 'bg-blue-50 text-blue-700 border-blue-200',
          icon: Eye
        };
      case 'Rejected':
        return {
          label: isHi ? 'अस्वीकृत' : 'Not Selected',
          color: 'bg-red-50 text-red-700 border-red-200',
          icon: XCircle
        };
      case 'Applied':
      default:
        return {
          label: isHi ? 'आवेदन भेजा गया' : 'Applied',
          color: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: Clock
        };
    }
  };

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold text-brandCharcoal font-hindi">
            {isHi ? 'मेरे आवेदन (My Applications)' : 'My Applications'}
          </h1>
          <p className="text-xs text-brandMuted">
            {isHi ? `कुल ${applications.length} नौकरियों में आवेदन किया है` : `${applications.length} jobs applied`}
          </p>
        </div>

        {applications.length > 0 && (
          <TTSButton
            text={`आपने कुल ${applications.length} नौकरियों में आवेदन किया है। सबसे नया आवेदन ${applications[0].jobTitle} के लिए है, जिसकी स्थिति ${applications[0].statusHi || applications[0].status} है।`}
            label={isHi ? 'स्टेटस सुनें' : 'Listen Status'}
            size="default"
          />
        )}
      </div>

      {/* Empty State */}
      {applications.length === 0 ? (
        <div className="bg-brandSurface border border-brandBorder rounded-3xl p-8 text-center space-y-3 shadow-subtle">
          <div className="w-12 h-12 rounded-full bg-brandBg border border-brandBorder mx-auto flex items-center justify-center text-brandMuted">
            <Inbox className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-brandCharcoal font-hindi">
              {isHi ? 'अभी कोई आवेदन नहीं है' : 'No Applications Yet'}
            </h3>
            <p className="text-xs text-brandMuted max-w-xs mx-auto">
              {isHi
                ? 'बोलकर अपने आस-पास का काम ढूंढें और तुरंत आवेदन करें।'
                : 'Use your voice to discover nearby work and apply instantly.'}
            </p>
          </div>
          <button
            onClick={() => navigate('/voice-search')}
            className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-full"
          >
            {isHi ? 'काम खोजें' : 'Find Jobs'}
          </button>
        </div>
      ) : (
        /* Applications List */
        <div className="space-y-3">
          {applications.map((app) => {
            const statusConfig = getStatusBadge(app.status);
            const StatusIcon = statusConfig.icon;
            const cardTTS = `${app.jobTitle}। ठेकेदार: ${app.contractorName}। स्थिति: ${app.statusHi || app.status}। ${app.statusDesc || ''}`;

            return (
              <div
                key={app.id}
                className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle space-y-3"
              >
                {/* Top header: Job Title & Status */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-brandCharcoal font-hindi leading-snug">
                      {app.jobTitle}
                    </h3>
                    <p className="text-xs text-brandMuted mt-0.5">
                      {app.contractorName} • {app.location}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${statusConfig.color}`}
                  >
                    <StatusIcon className="w-3.5 h-3.5" />
                    <span>{statusConfig.label}</span>
                  </span>
                </div>

                {app.syncState === 'pending' && (
                  <p className="text-xs text-amber-900 bg-amber-50 p-2.5 rounded-xl border border-amber-200 font-hindi">
                    {isHi
                      ? 'अभी ठेकेदार तक नहीं पहुंचा। इंटरनेट मिलते ही भेज दिया जाएगा।'
                      : 'Not sent yet. It will be sent when you are online.'}
                  </p>
                )}

                {/* Status description explanation */}
                {app.statusDesc && app.syncState !== 'pending' && (
                  <p className="text-xs text-brandCharcoal/80 bg-brandBg p-2.5 rounded-xl border border-brandBorder/60 font-hindi leading-relaxed">
                    {app.statusDesc}
                  </p>
                )}

                {/* Footer: Date & Listen Button */}
                <div className="flex items-center justify-between pt-1 border-t border-brandBorder/50 text-[11px] text-brandMuted">
                  <span>आवेदन: {app.appliedDateFormatted || app.appliedDate}</span>
                  <TTSButton text={cardTTS} size="compact" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
