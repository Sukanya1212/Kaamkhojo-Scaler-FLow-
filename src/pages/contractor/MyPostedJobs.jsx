import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Users,
  MapPin,
  Calendar,
  IndianRupee,
  CheckCircle2,
  Check,
  PlusCircle,
  Eye,
  Phone,
  Clock,
  ArrowRight,
  Flame,
  MessageSquare,
  Sparkles,
  Trash2
} from 'lucide-react';
import TTSButton from '../../components/voice/TTSButton';
import BoostJobModal from '../../components/contractor/BoostJobModal';
import { useWorker } from '../../context/WorkerContext';
import { contractorService } from '../../services/contractorService';
import { localizeText } from '../../utils/localize';
import WorkerAvatar from '../../components/common/WorkerAvatar';

/**
 * Screen 6: My Posted Jobs
 * Displays contractor job listings with statuses:
 * - Active
 * - Filled
 * - Expired
 * Allows contractors to:
 * - View job details & worker breakdown
 * - Mark a job as filled
 * - View received worker applications
 */
export default function MyPostedJobs() {
  const navigate = useNavigate();
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  const [jobs, setJobs] = useState([]);
  const [selectedJobForModal, setSelectedJobForModal] = useState(null);
  const [boostTargetJob, setBoostTargetJob] = useState(null);

  useEffect(() => {
    loadJobs();
    contractorService.fetchReceivedApplications().then(loadJobs);
  }, []);

  const loadJobs = () => {
    setJobs(contractorService.getPostedJobsWithApplications());
  };

  const handleMarkFilled = (jobId, e) => {
    e.stopPropagation();
    contractorService.markJobFilled(jobId);
    loadJobs();
  };

  const handleDeleteJob = (jobId, e) => {
    e.stopPropagation();
    contractorService.deleteJob(jobId);
    loadJobs();
  };

  const handleClearAllJobs = () => {
    const question = isHi
      ? 'क्या आप अपनी सभी जॉब हटाना चाहते हैं? यह वापस नहीं होगा।'
      : 'Delete all your jobs? This cannot be undone.';
    if (!window.confirm(question)) return;
    contractorService.clearAllPostedJobs(); // removed here at once, the server follows
    loadJobs();
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold text-brandCharcoal font-hindi">
            {isHi ? 'मेरी पोस्ट की गई जॉब्स' : 'My Posted Jobs'}
          </h1>
          <p className="text-xs text-brandMuted">
            {isHi ? `कुल ${jobs.length} जॉब पोस्ट की गई हैं` : `${jobs.length} jobs posted`}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {jobs.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllJobs}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold active:scale-95 transition-transform"
              title={isHi ? 'सभी जॉब हटाएं' : 'Delete All Jobs'}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isHi ? 'सभी हटाएं' : 'Clear All'}</span>
            </button>
          )}
          <button
            onClick={() => navigate('/contractor/create-job')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary hover:bg-primary-dark text-white text-xs font-bold shadow-subtle active:scale-95 transition-transform"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{isHi ? 'नई जॉब पोस्ट' : 'Post Job'}</span>
          </button>
        </div>
      </div>

      {/* Jobs List */}
      <div className="space-y-3">
        {jobs.length === 0 ? (
          <div className="bg-brandSurface border border-brandBorder rounded-3xl p-8 text-center space-y-4 shadow-card">
            <div className="w-16 h-16 rounded-3xl bg-secondary/15 text-secondary flex items-center justify-center mx-auto">
              <Briefcase className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-brandCharcoal font-hindi">
                {isHi ? 'आपने अभी तक कोई जॉब पोस्ट नहीं की है' : 'You haven’t posted any jobs yet'}
              </h2>
              <p className="text-xs text-brandMuted max-w-xs mx-auto leading-relaxed">
                {isHi
                  ? 'अपनी साइट के लिए कारीगरों की जरूरत बोलकर या फ़ॉर्म भरकर तुरंत पोस्ट करें।'
                  : 'Post requirements for your site by speaking or filling a quick form.'}
              </p>
            </div>
            <div className="pt-2 max-w-xs mx-auto flex flex-col gap-2">
              <button
                type="button"
                onClick={() => navigate('/contractor/create-job', { state: { mode: 'voice' } })}
                className="w-full py-3 px-4 rounded-2xl bg-primary hover:bg-primary-dark text-white font-bold text-xs shadow-subtle flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <span>{isHi ? '🎙️ बोलकर जॉब पोस्ट करें' : 'Post Job via Voice'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/contractor/create-job', { state: { mode: 'manual' } })}
                className="w-full py-2.5 px-4 rounded-2xl bg-brandBg hover:bg-brandBorder border border-brandBorder text-brandCharcoal font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <span>{isHi ? '📝 फ़ॉर्म भरकर पोस्ट करें' : 'Fill Form Manually'}</span>
              </button>
            </div>
          </div>
        ) : (
          jobs.map((job) => {
          const isActive = job.status === 'Active';
          const displayStatus = localizeText(job.statusHi || job.status, isHi);
          const displayDate = localizeText(job.createdAtFormatted || job.createdAt, isHi);
          const displayTitle = localizeText(job.title, isHi);
          const ttsJob = isHi
            ? `${displayTitle}। स्थान: ${job.location}। स्थिति: ${displayStatus}। कुल ${job.totalWorkersRequired} वर्कर चाहिए। ${job.applicationsCount} कारीगरों ने आवेदन किया है।`
            : `${displayTitle}. Location: ${job.location}. Status: ${displayStatus}. ${job.totalWorkersRequired} workers required. ${job.applicationsCount} applications received.`;

          return (
            <div
              key={job.id}
              onClick={() => setSelectedJobForModal(job)}
              className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle space-y-3 hover:border-secondary/50 cursor-pointer transition-all"
            >
              {/* Header: Title & Status */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-gray-100 text-gray-700 border-gray-200'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-600' : 'bg-gray-500'}`} />
                      {displayStatus}
                    </span>
                    <span className="text-[11px] text-brandMuted">
                      {displayDate}
                    </span>
                    {job.isUrgent && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                        <Flame className="w-2.5 h-2.5" />
                        URGENT
                      </span>
                    )}
                    {job.smsBlast?.sent && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                        <MessageSquare className="w-2.5 h-2.5" />
                        {job.smsBlast.recipientCount || 50} SMS
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-brandCharcoal font-hindi leading-snug">
                    {displayTitle}
                  </h3>
                </div>

                <TTSButton text={ttsJob} size="compact" />
              </div>

              {/* Workers required breakdown */}
              <div className="bg-brandBg border border-brandBorder/70 rounded-xl p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-brandMuted font-medium">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-primary" />
                    {job.location}
                  </span>
                  <span className="flex items-center gap-1 text-primary font-bold">
                    <Users className="w-3.5 h-3.5" />
                    {job.totalWorkersRequired} {isHi ? 'वर्कर चाहिए' : 'Workers needed'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {job.workers.map((w, idx) => (
                    <span
                      key={idx}
                      className="bg-brandSurface border border-brandBorder px-2 py-0.5 rounded-lg text-[11px] font-bold text-brandCharcoal"
                    >
                      {w.quantity} × {w.skill} (₹{w.dailyWage})
                    </span>
                  ))}
                </div>
              </div>

              {/* Action Footer: Applications Count & Mark Filled */}
              <div className="flex items-center justify-between pt-1 border-t border-brandBorder/50 text-xs">
                <span className="font-semibold text-secondary flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  <span>
                    {job.applications?.length || job.applicationsCount || 0} {isHi ? 'आवेदन मिले' : 'Applications'}
                  </span>
                </span>

                <div className="flex items-center gap-1.5">
                  {isActive && !(job.isFeatured && job.smsBlast?.sent) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setBoostTargetJob(job);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-300 hover:bg-amber-100 text-[11px] font-bold text-amber-900 active:scale-95"
                    >
                      <Sparkles className="w-3 h-3 text-amber-600" />
                      <span>{isHi ? 'तत्काल करें' : 'Immediate'}</span>
                    </button>
                  )}
                  {isActive && (
                    <button
                      type="button"
                      onClick={(e) => handleMarkFilled(job.id, e)}
                      className="px-2.5 py-1 rounded-full bg-brandBg border border-brandBorder hover:border-secondary text-[11px] font-bold text-brandCharcoal active:scale-95"
                    >
                      {isHi ? '✓ पूरा हुआ' : '✓ Mark Filled'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handleDeleteJob(job.id, e)}
                    className="p-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 active:scale-95"
                    title={isHi ? 'जॉब हटाएं' : 'Delete Job'}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                  <span className="text-[11px] font-bold text-primary inline-flex items-center gap-0.5">
                    {isHi ? 'विवरण' : 'Details'} <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </div>
          );
        }))}
      </div>

      {/* Modal / Bottom Drawer for Job Details & Applications */}
      {selectedJobForModal && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-end justify-center p-0 backdrop-blur-xs"
          onClick={() => setSelectedJobForModal(null)}
        >
          <div
            className="bg-brandSurface w-full max-w-md rounded-t-3xl p-5 space-y-4 max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom-5 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-1 bg-brandBorder rounded-full mx-auto -mt-1 mb-2" />

            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block">
                  {isHi ? 'जॉब विवरण एवं आवेदन' : 'Job Details & Applications'}
                </span>
                <h2 className="text-base font-bold text-brandCharcoal font-hindi">
                  {localizeText(selectedJobForModal.title, isHi)}
                </h2>
              </div>
              <button
                onClick={() => setSelectedJobForModal(null)}
                className="text-xs font-bold text-brandMuted hover:text-brandCharcoal p-1"
              >
                {isHi ? '✕ बंद करें' : '✕ Close'}
              </button>
            </div>

            {/* Applications List */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-brandCharcoal uppercase tracking-wider block">
                {isHi ? 'प्राप्त आवेदन' : 'Received Applications'} ({selectedJobForModal.applications?.length || 0}):
              </span>

              {(!selectedJobForModal.applications || selectedJobForModal.applications.length === 0) ? (
                <div className="p-4 bg-brandBg rounded-2xl text-center text-xs text-brandMuted">
                  {isHi
                    ? 'अभी तक कोई नया आवेदन प्राप्त नहीं हुआ है। कारीगरों द्वारा आवेदन किए जाने पर यहाँ दिखाई देगा।'
                    : 'No applications received yet for this job.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedJobForModal.applications.map((app) => (
                    <div
                      key={app.id}
                      className="bg-brandBg border border-brandBorder rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <WorkerAvatar name={app.workerName} src={app.workerPhotoUrl} zoomable />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-brandCharcoal">{app.workerName}</p>
                          <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md ${
                            app.status === 'Accepted'
                              ? 'bg-emerald-50 text-emerald-700'
                              : app.status === 'Rejected'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}>
                            {app.status === 'Accepted'
                              ? (isHi ? 'स्वीकृत' : 'Accepted')
                              : app.status === 'Rejected'
                              ? (isHi ? 'अस्वीकृत' : 'Rejected')
                              : (isHi ? 'प्रतीक्षारत' : 'Pending')}
                          </span>
                        </div>
                        <p className="text-[11px] text-brandMuted mt-0.5">
                          {app.skill} • अनुभव: {app.experience} • {app.appliedAt}
                        </p>
                      </div>

                      <a
                        href={`tel:${app.phone}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary hover:bg-primary-dark text-white font-bold text-xs shrink-0 active:scale-95 transition-all"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{isHi ? 'कॉल करें' : 'Call'}</span>
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedJobForModal(null)}
              className="w-full py-3 rounded-full bg-brandBg border border-brandBorder text-xs font-bold text-brandCharcoal"
            >
              {isHi ? 'वापस जाएं' : 'Go Back'}
            </button>
          </div>
        </div>
      )}

      <BoostJobModal
        isOpen={Boolean(boostTargetJob)}
        onClose={() => setBoostTargetJob(null)}
        job={boostTargetJob}
        onBoosted={() => loadJobs()}
      />
    </div>
  );
}
