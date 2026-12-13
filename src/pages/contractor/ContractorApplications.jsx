import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Phone,
  CheckCircle2,
  XCircle,
  Clock,
  Briefcase,
  MapPin,
  Calendar,
  ShieldCheck,
  Search,
  Filter,
  Check,
  RefreshCw
} from 'lucide-react';
import TTSButton from '../../components/voice/TTSButton';
import WorkerAvatar from '../../components/common/WorkerAvatar';
import { useWorker } from '../../context/WorkerContext';
import { contractorService } from '../../services/contractorService';

/**
 * Contractor Received Applications Page
 * Displays list of all workers who have applied to the contractor's jobs.
 * Allows contractor to:
 * 1. Filter by status (All / Pending / Accepted / Rejected)
 * 2. Directly call the worker with one tap (tel: URL)
 * 3. Accept or Reject worker applications with instant status sync
 * 4. Audio read-aloud of worker profiles and applications
 */
export default function ContractorApplications() {
  const navigate = useNavigate();
  const { language } = useWorker();
  const isHi = language === 'hi-IN';

  const [applications, setApplications] = useState([]);
  const [filterStatus, setFilterStatus] = useState('All');
  const [actionFeedback, setActionFeedback] = useState(null);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    loadApplications();
    refreshApplications();
  }, []);

  const loadApplications = () => {
    const apps = contractorService.getReceivedApplications();
    setApplications(apps);
  };

  const refreshApplications = async () => {
    setIsLoading(true);
    const result = await contractorService.fetchReceivedApplications();
    setIsLoading(false);
    loadApplications();
    setErrorMsg(
      result.ok
        ? null
        : (result.rejected && result.message) ||
            (isHi
              ? 'नए आवेदन लोड नहीं हो पाए। इंटरनेट जांचें और दोबारा कोशिश करें।'
              : 'Could not load new applications. Check your internet and try again.')
    );
  };

  const handleStatusChange = async (app, newStatus) => {
    const { workerName } = app;
    const result = await contractorService.changeApplicationStatus(app, newStatus);
    if (!result.ok) {
      setErrorMsg(isHi ? 'बदलाव सेव नहीं हुआ। कृपया दोबारा कोशिश करें।' : 'Change not saved. Please try again.');
      return;
    }
    setErrorMsg(null);
    loadApplications();
    const message = newStatus === 'Accepted'
      ? (isHi ? `${workerName} का आवेदन स्वीकार कर लिया गया!` : `Accepted ${workerName}'s application!`)
      : (isHi ? `${workerName} का आवेदन अस्वीकार कर दिया गया।` : `Rejected ${workerName}'s application.`);
    setActionFeedback(message);
    setTimeout(() => setActionFeedback(null), 3000);
  };

  const filteredApplications = applications.filter(app => {
    if (filterStatus === 'All') return true;
    return app.status === filterStatus;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Accepted':
        return {
          label: isHi ? 'स्वीकृत (Accepted)' : 'Accepted',
          color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          dot: 'bg-emerald-500'
        };
      case 'Rejected':
        return {
          label: isHi ? 'अस्वीकृत (Rejected)' : 'Rejected',
          color: 'bg-red-50 text-red-700 border-red-200',
          dot: 'bg-red-500'
        };
      case 'Pending':
      default:
        return {
          label: isHi ? 'प्रतीक्षारत (Pending)' : 'Pending',
          color: 'bg-amber-50 text-amber-700 border-amber-200',
          dot: 'bg-amber-500'
        };
    }
  };

  const ttsSummary = `ठेकेदार पोर्टल: कुल ${applications.length} कारीगरों ने काम के लिए आवेदन किया है। ${applications.filter(a => a.status === 'Pending').length} आवेदन अभी प्रतीक्षारत हैं।`;

  return (
    <div className="space-y-4 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold text-brandCharcoal font-hindi">
            {isHi ? 'कारीगर आवेदन (Applications)' : 'Worker Applications'}
          </h1>
          <p className="text-xs text-brandMuted">
            {isHi ? `कुल ${applications.length} कारीगरों ने आवेदन किया है` : `${applications.length} applications received`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={refreshApplications}
            disabled={isLoading}
            title={isHi ? 'ताज़ा करें' : 'Refresh'}
            className="p-1.5 rounded-full text-primary bg-brandSurface border border-brandBorder"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <TTSButton text={ttsSummary} label={isHi ? 'सुनें' : 'Listen'} size="compact" />
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 text-brandRed rounded-2xl text-xs font-bold">
          {errorMsg}
        </div>
      )}

      {/* Action Toast Feedback */}
      {actionFeedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-brandBg rounded-2xl border border-brandBorder/80 overflow-x-auto scrollbar-none">
        {[
          { id: 'All', labelHi: 'सभी (All)', labelEn: 'All', count: applications.length },
          { id: 'Pending', labelHi: 'प्रतीक्षारत', labelEn: 'Pending', count: applications.filter(a => a.status === 'Pending').length },
          { id: 'Accepted', labelHi: 'स्वीकृत', labelEn: 'Accepted', count: applications.filter(a => a.status === 'Accepted').length },
          { id: 'Rejected', labelHi: 'अस्वीकृत', labelEn: 'Rejected', count: applications.filter(a => a.status === 'Rejected').length }
        ].map(tab => {
          const isSelected = filterStatus === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              className={`flex-1 py-1.5 px-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center justify-center gap-1.5 ${
                isSelected
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-brandMuted hover:text-brandCharcoal hover:bg-brandSurface'
              }`}
            >
              <span>{isHi ? tab.labelHi : tab.labelEn}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                isSelected ? 'bg-white/20 text-white' : 'bg-brandBorder/80 text-brandCharcoal'
              }`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredApplications.length === 0 ? (
        <div className="bg-brandSurface border border-brandBorder rounded-3xl p-8 text-center space-y-3 shadow-subtle">
          <div className="w-12 h-12 rounded-full bg-brandBg border border-brandBorder mx-auto flex items-center justify-center text-brandMuted">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-brandCharcoal font-hindi">
            {isHi ? 'कोई आवेदन नहीं मिला' : 'No Applications Found'}
          </h3>
          <p className="text-xs text-brandMuted max-w-xs mx-auto">
            {isHi
              ? 'इस फ़िल्टर में अभी कोई आवेदन नहीं है। नई जॉब पोस्ट करने पर आपको यहाँ आवेदन प्राप्त होंगे।'
              : 'No applications match this filter. Newly received worker applications will appear here.'}
          </p>
          <button
            onClick={() => navigate('/contractor/create-job')}
            className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-full"
          >
            {isHi ? 'नई जॉब पोस्ट करें' : 'Post New Job'}
          </button>
        </div>
      ) : (
        /* Applications List */
        <div className="space-y-3">
          {filteredApplications.map(app => {
            const statusConfig = getStatusBadge(app.status);
            const appTTS = `कारीगर ${app.workerName}। हुनर: ${app.skill}। अनुभव: ${app.experience}। पद: ${app.jobTitle}। स्थिति: ${statusConfig.label}। फोन नंबर: ${app.phone}।`;

            return (
              <div
                key={app.id}
                className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle space-y-3 hover:border-secondary/50 transition-all"
              >
                {/* Top Row: Worker Avatar, Name & Status Badge */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <WorkerAvatar
                      name={app.workerName}
                      src={app.workerPhotoUrl}
                      zoomable
                      className="w-14 h-14 text-xl"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-sm font-bold text-brandCharcoal font-hindi">
                          {app.workerName}
                        </h2>
                        <ShieldCheck className="w-3.5 h-3.5 text-secondary" />
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs font-semibold text-secondary">
                          {app.skill}
                        </span>
                        <span className="text-[10px] text-brandMuted">
                          • {app.experience || 'अनुभवी'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${statusConfig.color}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
                    {statusConfig.label}
                  </span>
                </div>

                {/* Job Context & Application Time */}
                <div className="bg-brandBg border border-brandBorder/60 rounded-xl p-2.5 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 text-brandCharcoal font-semibold">
                    <Briefcase className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="truncate">{app.jobTitle}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-brandMuted pt-0.5">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-secondary shrink-0" />
                      {app.jobLocation || 'Kanpur'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 shrink-0" />
                      {app.appliedAt || 'हाल ही में'}
                    </span>
                  </div>
                </div>

                {/* Actions Row */}
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-brandBorder/50">
                  {/* Call Worker Directly */}
                  <a
                    href={`tel:${app.phone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary text-primary hover:text-white text-xs font-bold transition-all active:scale-95"
                    title="कारीगर को कॉल करें"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{isHi ? 'कॉल करें' : 'Call'}</span>
                  </a>

                  {/* Audio Readout */}
                  <TTSButton text={appTTS} size="compact" />

                  {/* Accept / Reject Buttons */}
                  <div className="flex items-center gap-1.5">
                    {app.status !== 'Accepted' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(app, 'Accepted')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-subtle active:scale-95 transition-all"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isHi ? 'रखें (Accept)' : 'Accept'}</span>
                      </button>
                    )}

                    {app.status !== 'Rejected' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(app, 'Rejected')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gray-100 hover:bg-red-50 text-gray-700 hover:text-red-600 border border-brandBorder text-xs font-semibold active:scale-95 transition-all"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{isHi ? 'मना करें' : 'Reject'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
