import { useState } from "react";
// Generate a simple UUID for client-side use
function generateUUID() {
  return 'xxxx-xxxx-4xxx-yxxx-xxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  }) + '-xxxx'.replace(/[x]/g, function() {
    return (Math.random() * 16 | 0).toString(16);
  });
}
import UploadSection from "@/components/upload-section";
import ResumeTabs from "@/components/resume-tabs";
import { useResumeAnalyzer } from "@/hooks/use-resume-analyzer";

export default function Home() {
  const [requestId] = useState(() => generateUUID());
  const [activeTab, setActiveTab] = useState('snapshot');
  const analyzer = useResumeAnalyzer(requestId, setActiveTab);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-teal-500 to-blue-600 rounded-lg flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-6 h-6 text-white">
                  <path fill="currentColor" d="M12 2L15 8H21L16 12L18 18L12 15L6 18L8 12L3 8H9L12 2Z"/>
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Mithra Resumes</h1>
                <p className="text-xs text-gray-600">AI-Powered Career Platform</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button className="text-gray-500 hover:text-gray-700" data-testid="button-help">
                <i className="fas fa-question-circle"></i>
              </button>
              <button className="text-gray-500 hover:text-gray-700" data-testid="button-settings">
                <i className="fas fa-cog"></i>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Left Sidebar - Upload & Controls */}
          <div className="lg:col-span-1">
            <UploadSection analyzer={analyzer} />
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3">
            <ResumeTabs analyzer={analyzer} activeTab={activeTab} setActiveTab={setActiveTab} />
          </div>
        </div>
      </div>
    </div>
  );
}
