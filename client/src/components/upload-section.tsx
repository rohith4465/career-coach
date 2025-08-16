import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import FileUpload from "@/components/ui/file-upload";
import { useToast } from "@/hooks/use-toast";
import { ROLE_TEMPLATES } from "@/lib/constants";
import type { UseResumeAnalyzerReturn } from "@/hooks/use-resume-analyzer";

interface UploadSectionProps {
  analyzer: UseResumeAnalyzerReturn;
}

export default function UploadSection({ analyzer }: UploadSectionProps) {
  const [jobDescription, setJobDescription] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const { toast } = useToast();

  const handleFileUpload = async (file: File) => {
    try {
      await analyzer.uploadResume(file);
      toast({
        title: "Success",
        description: "Resume uploaded and parsed successfully!",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Upload failed",
        variant: "destructive",
      });
    }
  };

  const handleAnalyze = async () => {
    try {
      const jd = jobDescription || (selectedRole ? ROLE_TEMPLATES[selectedRole] : undefined);
      await analyzer.analyzeResume(jd, selectedRole);
      toast({
        title: "Analysis Complete",
        description: "Resume analysis completed successfully!",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Analysis failed",
        variant: "destructive",
      });
    }
  };

  const handleCoaching = async () => {
    try {
      await analyzer.getCoaching();
      toast({
        title: "Coaching Complete",
        description: "AI suggestions generated successfully!",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Coaching failed",
        variant: "destructive",
      });
    }
  };

  const handleCareerPlan = async () => {
    try {
      await analyzer.getCareerPlan();
      toast({
        title: "Career Plan Ready",
        description: "Your personalized 90-day plan is ready!",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Career plan generation failed",
        variant: "destructive",
      });
    }
  };

  const handleExport = async () => {
    try {
      await analyzer.exportReport();
      toast({
        title: "Export Complete",
        description: "PDF report downloaded successfully!",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Export failed",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-24">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Get Started</h2>
      
      {/* Resume Upload */}
      <div className="mb-6">
        <Label className="block text-sm font-medium text-gray-700 mb-2">Upload Resume</Label>
        <FileUpload
          onFileSelect={handleFileUpload}
          accept=".pdf,.docx"
          maxSize={10 * 1024 * 1024} // 10MB
          isLoading={analyzer.isUploading}
          data-testid="file-upload-resume"
        />
      </div>

      {/* Job Description Input */}
      <div className="mb-6">
        <Label className="block text-sm font-medium text-gray-700 mb-2">Job Description (Optional)</Label>
        <div className="space-y-2">
          <Input
            type="url"
            placeholder="Paste JD link here..."
            value={jobUrl}
            onChange={(e) => setJobUrl(e.target.value)}
            className="text-sm"
            data-testid="input-job-url"
          />
          <div className="text-center text-xs text-gray-500">or</div>
          <Textarea
            placeholder="Paste job description text..."
            rows={3}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            className="text-sm resize-none"
            data-testid="textarea-job-description"
          />
        </div>
      </div>

      {/* Role Picker Fallback */}
      <div className="mb-6">
        <Label className="block text-sm font-medium text-gray-700 mb-2">Or Pick a Role</Label>
        <Select value={selectedRole} onValueChange={setSelectedRole} data-testid="select-role">
          <SelectTrigger className="text-sm">
            <SelectValue placeholder="Select role template..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="data-analyst">Data Analyst</SelectItem>
            <SelectItem value="full-stack-dev">Full-Stack Developer</SelectItem>
            <SelectItem value="lawyer">Lawyer</SelectItem>
            <SelectItem value="marketing-manager">Marketing Manager</SelectItem>
            <SelectItem value="product-manager">Product Manager</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Action Buttons */}
      <div className="space-y-3">
        <Button
          className="w-full bg-primary text-white hover:bg-blue-700"
          onClick={handleAnalyze}
          disabled={!analyzer.resumeId || analyzer.isAnalyzing}
          data-testid="button-analyze-resume"
        >
          <i className="fas fa-search mr-2"></i>
          {analyzer.isAnalyzing ? "Analyzing..." : "Analyze Resume"}
        </Button>
        
        <Button
          className="w-full bg-secondary text-white hover:bg-green-700"
          onClick={handleCoaching}
          disabled={!analyzer.analysis || analyzer.isCoaching}
          data-testid="button-ai-suggestions"
        >
          <i className="fas fa-lightbulb mr-2"></i>
          {analyzer.isCoaching ? "Generating..." : "AI Suggestions"}
        </Button>
        
        <Button
          className="w-full bg-purple-600 text-white hover:bg-purple-700"
          onClick={handleCareerPlan}
          disabled={!analyzer.analysis || analyzer.isPlanning}
          data-testid="button-career-plan"
        >
          <i className="fas fa-road mr-2"></i>
          {analyzer.isPlanning ? "Planning..." : "Career Plan"}
        </Button>
        
        <Button
          variant="outline"
          className="w-full"
          onClick={handleExport}
          disabled={!analyzer.analysis || analyzer.isExporting}
          data-testid="button-export-report"
        >
          <i className="fas fa-download mr-2"></i>
          {analyzer.isExporting ? "Exporting..." : "Export Report"}
        </Button>
      </div>
    </div>
  );
}
