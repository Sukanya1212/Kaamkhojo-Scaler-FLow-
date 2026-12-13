import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Users, Calendar, ArrowRight, CheckCircle2, Share2, Flame, Star, Clock } from 'lucide-react';
import TTSButton from '../voice/TTSButton';
import WhatsAppShareModal from '../voice/WhatsAppShareModal';
import { useWorker } from '../../context/WorkerContext';
import { localizeText, formatPostedDate } from '../../utils/localize';

export default function JobCard({ job }) {
  const navigate = useNavigate();
  const { hasApplied, language } = useWorker();
  const isHi = language === 'hi-IN';
  const jobId = job._id || job.id;
  const applied = hasApplied(jobId);

  const [showShareModal, setShowShareModal] = useState(false);

  // Localized fields & TTS read-aloud in the user's selected language
  const displaySkill = localizeText(job.skillLabel || job.skill, isHi);
  const displayTitle = localizeText(job.title, isHi);
  const displayStarts = localizeText(job.workStarts, isHi);
  const speechText = isHi
    ? `${displaySkill} का काम। स्थान ${job.location}, यह आपकी जगह से ${job.distance} किलोमीटर दूर है। इसमें ${job.dailyWage} रुपये रोजाना नकद दिहाड़ी मिलेगी। कुल ${job.workersRequired} कारीगर चाहिए, और काम ${displayStarts} शुरू होगा।`
    : `${displayTitle} in ${job.location}, ${job.distance} kilometers away. Daily wage is ${job.dailyWage} rupees per day. ${job.workersRequired} workers required, starting ${displayStarts}.`;

  const isHighlighted = Boolean(job.isFeatured || job.isUrgent);

  const handleCardClick = () => {
    navigate(`/jobs/${jobId}`);
  };

  return (
    <>
      <div
        onClick={handleCardClick}
        className={`bg-brandSurface rounded-2xl p-4 shadow-subtle hover:shadow-card transition-all cursor-pointer relative group flex flex-col justify-between ${
          isHighlighted
            ? 'border-2 border-amber-400/80 ring-1 ring-amber-200/60'
            : 'border border-brandBorder hover:border-secondary/50'
        }`}
      >
        <div>
          {/* Urgent / Featured Contractor Boost Strip */}
          {isHighlighted && (
            <div className="flex items-center gap-1.5 mb-2">
              {job.isUrgent && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                  <Flame className="w-3 h-3 text-amber-600" />
                  {isHi ? 'तत्काल भर्ती (URGENT)' : 'URGENT'}
                </span>
              )}
              {job.isFeatured && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-primary/10 text-primary border border-primary/20">
                  <Star className="w-3 h-3 fill-primary text-primary" />
                  {isHi ? 'फीचर्ड' : 'FEATURED'}
                </span>
              )}
            </div>
          )}

          {/* Top Bar: Wage badge & Distance */}
          <div className="flex items-start justify-between gap-2 mb-2.5">
            <div className="flex flex-col">
              <span className="text-[11px] font-semibold text-secondary uppercase tracking-wider">
                {displaySkill}
              </span>
              <h3 className="text-base font-bold text-brandCharcoal leading-snug group-hover:text-primary transition-colors mt-0.5">
                {displayTitle}
              </h3>
            </div>

            {/* Prominent Daily Wage Badge */}
            <div className="flex flex-col items-end shrink-0 bg-brandAccent/40 border border-brandAccent px-2.5 py-1.5 rounded-xl text-right">
              <div className="flex items-baseline font-bold text-primary-dark">
                <span className="text-xs">₹</span>
                <span className="text-lg leading-none">{job.dailyWage}</span>
              </div>
              <span className="text-[10px] font-semibold text-brandCharcoal/70">
                {isHi ? 'प्रति दिन' : 'per day'}
              </span>
            </div>
          </div>

          {/* Location, Distance & Posted Date */}
          <div className="flex flex-wrap items-center text-xs text-brandMuted gap-1.5 mb-3 font-medium">
            <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate">{job.location}</span>
            <span className="inline-block w-1 h-1 rounded-full bg-brandBorder shrink-0" />
            <span className="font-semibold text-primary shrink-0 bg-primary/10 px-1.5 py-0.5 rounded-md">
              {job.distance} km
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-brandMuted bg-brandBg border border-brandBorder/70 px-1.5 py-0.5 rounded-md ml-auto">
              <Clock className="w-2.5 h-2.5 text-secondary" />
              {formatPostedDate(job.createdAt, isHi)}
            </span>
          </div>

          {/* Quick Meta Badges: Schedule & Workers */}
          <div className="grid grid-cols-2 gap-2 text-xs py-2 px-3 bg-brandBg rounded-xl border border-brandBorder/60 mb-3.5">
            <div className="flex items-center gap-1.5 text-brandCharcoal">
              <Users className="w-3.5 h-3.5 text-secondary shrink-0" />
              <span className="truncate">
                <strong>{job.workersRequired}</strong> {isHi ? 'वर्कर चाहिए' : 'Workers'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-brandCharcoal">
              <Calendar className="w-3.5 h-3.5 text-secondary shrink-0" />
              <span className="truncate">
                {displayStarts}
              </span>
            </div>
          </div>
        </div>

        {/* Action Footer: Listen, WhatsApp Share & Apply CTA */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-brandBorder/50 mt-1">
          <div className="flex items-center gap-1.5">
            {/* Listen Action Button */}
            <TTSButton text={speechText} label={isHi ? 'सुनें' : 'Listen'} size="default" />

            {/* 1-Tap WhatsApp Referral Share Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowShareModal(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 active:scale-95 transition-all"
              title={isHi ? 'व्हाट्सऐप पर भेजें' : 'Share on WhatsApp'}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isHi ? 'भेजें' : 'Share'}</span>
            </button>
          </div>

          {/* Quick Status / Details Button */}
          {applied ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-secondary bg-secondary/10 px-3 py-1.5 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isHi ? 'आवेदन जमा है' : 'Applied'}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/jobs/${jobId}`);
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:text-primary-dark group/btn px-2.5 py-1.5 rounded-full hover:bg-brandBg transition-colors"
            >
              <span>{isHi ? 'विवरण देखें' : 'View Job'}</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
            </button>
          )}
        </div>
      </div>

      <WhatsAppShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        job={job}
      />
    </>
  );
}
