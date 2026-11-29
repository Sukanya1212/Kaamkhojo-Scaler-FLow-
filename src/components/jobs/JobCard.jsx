import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Users, Calendar, IndianRupee, Clock, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import TTSButton from '../voice/TTSButton';
import { useWorker } from '../../context/WorkerContext';

export default function JobCard({ job }) {
  const navigate = useNavigate();
  const { hasApplied, language } = useWorker();
  const isHi = language === 'hi-IN';
  const applied = hasApplied(job.id);

  // Formatted natural Hindi read-aloud sentence for TTS
  const cleanTitle = (job.skillLabel || job.title).replace(/\(.*?\)/g, '').trim();
  const speechText = `${cleanTitle} का काम। स्थान ${job.location}, यह आपकी जगह से ${job.distance} किलोमीटर दूर है। इसमें ${job.dailyWage} रुपये रोजाना नकद दिहाड़ी मिलेगी। कुल ${job.workersRequired} कारीगर चाहिए, और काम ${job.workStarts} शुरू होगा।`;

  const jobId = job._id || job.id;

  const handleCardClick = () => {
    navigate(`/jobs/${jobId}`);
  };

  return (
    <div
      onClick={handleCardClick}
      className="bg-brandSurface border border-brandBorder rounded-2xl p-4 shadow-subtle hover:border-secondary/50 hover:shadow-card transition-all cursor-pointer relative group flex flex-col justify-between"
    >
      <div>
        {/* Top Bar: Wage badge & Distance */}
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-secondary uppercase tracking-wider">
              {job.skillLabel || job.skill}
            </span>
            <h3 className="text-base font-bold text-brandCharcoal leading-snug group-hover:text-primary transition-colors mt-0.5">
              {job.title}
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

        {/* Location & Distance */}
        <div className="flex items-center text-xs text-brandMuted gap-1.5 mb-3 font-medium">
          <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="truncate">{job.location}</span>
          <span className="inline-block w-1 h-1 rounded-full bg-brandBorder shrink-0" />
          <span className="font-semibold text-primary shrink-0 bg-primary/10 px-1.5 py-0.5 rounded-md">
            {job.distance} km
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
              {job.workStarts}
            </span>
          </div>
        </div>
      </div>

      {/* Action Footer: Listen & Apply CTA */}
      <div className="flex items-center justify-between pt-1 border-t border-brandBorder/50 mt-1">
        {/* Listen Action Button */}
        <TTSButton text={speechText} label="सुनें" size="default" />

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
            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:text-primary-dark group/btn px-3 py-1.5 rounded-full hover:bg-brandBg transition-colors"
          >
            <span>{isHi ? 'विवरण देखें' : 'View Job'}</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
          </button>
        )}
      </div>
    </div>
  );
}
