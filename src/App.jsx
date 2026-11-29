import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Home from './pages/Home';
import VoiceSearch from './pages/VoiceSearch';
import JobResults from './pages/JobResults';
import JobDetails from './pages/JobDetails';
import ApplicationSuccess from './pages/ApplicationSuccess';
import MyApplications from './pages/MyApplications';
import Profile from './pages/Profile';

// Contractor Module Pages
import ContractorDashboard from './pages/contractor/ContractorDashboard';
import VoiceJobCreation from './pages/contractor/VoiceJobCreation';
import JobPreview from './pages/contractor/JobPreview';
import JobPublishedSuccess from './pages/contractor/JobPublishedSuccess';
import MyPostedJobs from './pages/contractor/MyPostedJobs';
import ContractorApplications from './pages/contractor/ContractorApplications';
import ContractorProfile from './pages/contractor/ContractorProfile';

export default function App() {
  return (
    <Layout>
      <Routes>
        {/* Worker Module Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/voice-search" element={<VoiceSearch />} />
        <Route path="/jobs" element={<JobResults />} />
        <Route path="/jobs/:id" element={<JobDetails />} />
        <Route path="/application-success" element={<ApplicationSuccess />} />
        <Route path="/my-applications" element={<MyApplications />} />
        <Route path="/profile" element={<Profile />} />

        {/* Contractor Module Routes */}
        <Route path="/contractor" element={<ContractorDashboard />} />
        <Route path="/contractor/create-job" element={<VoiceJobCreation />} />
        <Route path="/contractor/preview-job" element={<JobPreview />} />
        <Route path="/contractor/published-success" element={<JobPublishedSuccess />} />
        <Route path="/contractor/my-jobs" element={<MyPostedJobs />} />
        <Route path="/contractor/applications" element={<ContractorApplications />} />
        <Route path="/contractor/profile" element={<ContractorProfile />} />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
