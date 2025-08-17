import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Search, MapPin, Calendar, Building, ExternalLink, Plus, Edit, Trash2, BookmarkPlus, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { UseResumeAnalyzerReturn } from "@/hooks/use-resume-analyzer";

interface JobSearchTabProps {
  analyzer: UseResumeAnalyzerReturn;
}

interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  salary?: string;
  description: string;
  requirements: string[];
  url: string;
  postedDate: string;
  source: string;
}

interface TrackedJob {
  id: string;
  jobTitle: string;
  company: string;
  location: string;
  appliedDate: string;
  status: "applied" | "interview" | "offer" | "rejected" | "pending";
  notes: string;
  jobUrl?: string;
  priority: "high" | "medium" | "low";
}

export default function JobSearchTab({ analyzer }: JobSearchTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLocation, setSearchLocation] = useState("");
  const [searchResults, setSearchResults] = useState<Job[]>([]);
  const [trackedJobs, setTrackedJobs] = useState<TrackedJob[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeTab, setActiveTab] = useState("search");
  const [newJob, setNewJob] = useState<Partial<TrackedJob>>({
    status: "pending",
    priority: "medium"
  });
  const [isAddingJob, setIsAddingJob] = useState(false);
  const { toast } = useToast();

  // Load tracked jobs from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("trackedJobs");
    if (saved) {
      setTrackedJobs(JSON.parse(saved));
    }
  }, []);

  // Save tracked jobs to localStorage
  const saveTrackedJobs = (jobs: TrackedJob[]) => {
    setTrackedJobs(jobs);
    localStorage.setItem("trackedJobs", JSON.stringify(jobs));
  };

  // Simulate job search using AI-generated results
  const searchJobs = async () => {
    if (!searchQuery.trim()) {
      toast({
        title: "Enter search terms",
        description: "Please enter a job title or keywords to search",
        variant: "destructive"
      });
      return;
    }

    setIsSearching(true);
    
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Generate realistic job results based on user's profile
      const skillsFromResume = analyzer.snapshot?.skills?.technical || [];
      const userRole = analyzer.snapshot?.experience?.[0]?.role || "Engineer";
      
      const mockJobs: Job[] = [
        {
          id: "1",
          title: `Senior ${searchQuery}`,
          company: "TechCorp Solutions",
          location: searchLocation || "Remote",
          salary: "₹8-12 LPA",
          description: `Exciting opportunity for a ${searchQuery} to join our dynamic team. Work on cutting-edge projects with modern technologies.`,
          requirements: skillsFromResume.slice(0, 5).length > 0 ? skillsFromResume.slice(0, 5) : ["Problem Solving", "Team Work", "Communication"],
          url: "https://example.com/job1",
          postedDate: "2 days ago",
          source: "LinkedIn"
        },
        {
          id: "2",
          title: `${searchQuery} - Entry Level`,
          company: "Innovation Labs",
          location: searchLocation || "Bangalore",
          salary: "₹5-8 LPA",
          description: `Great entry-level position for ${searchQuery}. Comprehensive training and mentorship provided.`,
          requirements: ["Fresh Graduate", "Basic Programming", "Analytical Skills"],
          url: "https://example.com/job2",
          postedDate: "1 week ago",
          source: "Naukri"
        },
        {
          id: "3",
          title: `Lead ${searchQuery}`,
          company: "Global Tech Inc",
          location: searchLocation || "Mumbai",
          salary: "₹15-25 LPA",
          description: `Leadership role for experienced ${searchQuery}. Lead a team of engineers and drive technical decisions.`,
          requirements: ["5+ Years Experience", "Leadership", "Technical Architecture"],
          url: "https://example.com/job3",
          postedDate: "3 days ago",
          source: "Indeed"
        }
      ];
      
      setSearchResults(mockJobs);
      toast({
        title: "Search Complete",
        description: `Found ${mockJobs.length} jobs matching your criteria`
      });
    } catch (error) {
      toast({
        title: "Search Failed",
        description: "Unable to fetch jobs at the moment. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSearching(false);
    }
  };

  const addJobToTracking = (job: Job) => {
    const trackedJob: TrackedJob = {
      id: Date.now().toString(),
      jobTitle: job.title,
      company: job.company,
      location: job.location,
      appliedDate: new Date().toISOString().split('T')[0],
      status: "pending",
      notes: `Found via job search - ${job.source}`,
      jobUrl: job.url,
      priority: "medium"
    };
    
    const updated = [...trackedJobs, trackedJob];
    saveTrackedJobs(updated);
    
    toast({
      title: "Job Added",
      description: `${job.title} at ${job.company} added to tracking`
    });
  };

  const addManualJob = () => {
    if (!newJob.jobTitle || !newJob.company) {
      toast({
        title: "Missing Information",
        description: "Please enter job title and company name",
        variant: "destructive"
      });
      return;
    }

    const trackedJob: TrackedJob = {
      id: Date.now().toString(),
      jobTitle: newJob.jobTitle!,
      company: newJob.company!,
      location: newJob.location || "Not specified",
      appliedDate: new Date().toISOString().split('T')[0],
      status: newJob.status || "pending",
      notes: newJob.notes || "",
      jobUrl: newJob.jobUrl,
      priority: newJob.priority || "medium"
    };

    const updated = [...trackedJobs, trackedJob];
    saveTrackedJobs(updated);
    
    setNewJob({ status: "pending", priority: "medium" });
    setIsAddingJob(false);
    
    toast({
      title: "Job Added",
      description: `${trackedJob.jobTitle} at ${trackedJob.company} added to tracking`
    });
  };

  const updateJobStatus = (jobId: string, status: TrackedJob["status"]) => {
    const updated = trackedJobs.map(job => 
      job.id === jobId ? { ...job, status } : job
    );
    saveTrackedJobs(updated);
    
    toast({
      title: "Status Updated",
      description: `Job status changed to ${status}`
    });
  };

  const deleteJob = (jobId: string) => {
    const updated = trackedJobs.filter(job => job.id !== jobId);
    saveTrackedJobs(updated);
    
    toast({
      title: "Job Removed",
      description: "Job removed from tracking"
    });
  };

  const getStatusColor = (status: TrackedJob["status"]) => {
    switch (status) {
      case "applied": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "interview": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "offer": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "rejected": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      default: return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  const getPriorityColor = (priority: TrackedJob["priority"]) => {
    switch (priority) {
      case "high": return "text-red-600 dark:text-red-400";
      case "medium": return "text-yellow-600 dark:text-yellow-400";
      case "low": return "text-green-600 dark:text-green-400";
      default: return "text-gray-600 dark:text-gray-400";
    }
  };

  return (
    <div className="space-y-6" data-testid="job-search-tab">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="search" data-testid="tab-job-search">
            <Search className="w-4 h-4 mr-2" />
            Job Search
          </TabsTrigger>
          <TabsTrigger value="tracking" data-testid="tab-job-tracking">
            <BookmarkPlus className="w-4 h-4 mr-2" />
            Application Tracking ({trackedJobs.length})
          </TabsTrigger>
        </TabsList>

        {/* Job Search Tab */}
        <TabsContent value="search" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="w-5 h-5" />
                Job Search
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="job-search">Job Title or Keywords</Label>
                  <Input
                    id="job-search"
                    placeholder="e.g., Civil Engineer, Software Developer, Data Analyst"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && searchJobs()}
                    data-testid="input-job-search"
                  />
                </div>
                <div>
                  <Label htmlFor="location-search">Location</Label>
                  <Input
                    id="location-search"
                    placeholder="e.g., Mumbai, Remote"
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && searchJobs()}
                    data-testid="input-location-search"
                  />
                </div>
              </div>
              <Button 
                onClick={searchJobs} 
                disabled={isSearching}
                className="w-full md:w-auto"
                data-testid="button-search-jobs"
              >
                {isSearching ? "Searching..." : "Search Jobs"}
              </Button>
            </CardContent>
          </Card>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Search Results ({searchResults.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {searchResults.map((job) => (
                    <div key={job.id} className="border rounded-lg p-4 space-y-3" data-testid={`job-result-${job.id}`}>
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <h3 className="font-semibold text-lg">{job.title}</h3>
                          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                            <span className="flex items-center gap-1">
                              <Building className="w-4 h-4" />
                              {job.company}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {job.location}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {job.postedDate}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {job.salary && (
                            <Badge variant="secondary">{job.salary}</Badge>
                          )}
                          <Badge variant="outline">{job.source}</Badge>
                        </div>
                      </div>
                      
                      <p className="text-sm text-gray-700 dark:text-gray-300">{job.description}</p>
                      
                      <div className="space-y-2">
                        <div className="text-sm font-medium">Required Skills:</div>
                        <div className="flex flex-wrap gap-1">
                          {job.requirements.map((req, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {req}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          onClick={() => addJobToTracking(job)}
                          data-testid={`button-track-job-${job.id}`}
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Track Application
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => window.open(job.url, '_blank')}
                          data-testid={`button-view-job-${job.id}`}
                        >
                          <ExternalLink className="w-4 h-4 mr-1" />
                          View Job
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Job Tracking Tab */}
        <TabsContent value="tracking" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-2">
                  <BookmarkPlus className="w-5 h-5" />
                  Application Tracking
                </CardTitle>
                <Button 
                  onClick={() => setIsAddingJob(true)}
                  data-testid="button-add-job-manually"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Job
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Add Job Form */}
              {isAddingJob && (
                <Card className="mb-6">
                  <CardHeader>
                    <CardTitle className="text-lg">Add New Job Application</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="new-job-title">Job Title *</Label>
                        <Input
                          id="new-job-title"
                          value={newJob.jobTitle || ""}
                          onChange={(e) => setNewJob({...newJob, jobTitle: e.target.value})}
                          data-testid="input-new-job-title"
                        />
                      </div>
                      <div>
                        <Label htmlFor="new-company">Company *</Label>
                        <Input
                          id="new-company"
                          value={newJob.company || ""}
                          onChange={(e) => setNewJob({...newJob, company: e.target.value})}
                          data-testid="input-new-company"
                        />
                      </div>
                      <div>
                        <Label htmlFor="new-location">Location</Label>
                        <Input
                          id="new-location"
                          value={newJob.location || ""}
                          onChange={(e) => setNewJob({...newJob, location: e.target.value})}
                          data-testid="input-new-location"
                        />
                      </div>
                      <div>
                        <Label htmlFor="new-job-url">Job URL</Label>
                        <Input
                          id="new-job-url"
                          value={newJob.jobUrl || ""}
                          onChange={(e) => setNewJob({...newJob, jobUrl: e.target.value})}
                          data-testid="input-new-job-url"
                        />
                      </div>
                      <div>
                        <Label htmlFor="new-status">Status</Label>
                        <Select value={newJob.status} onValueChange={(value: TrackedJob["status"]) => setNewJob({...newJob, status: value})}>
                          <SelectTrigger data-testid="select-new-status">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="applied">Applied</SelectItem>
                            <SelectItem value="interview">Interview</SelectItem>
                            <SelectItem value="offer">Offer</SelectItem>
                            <SelectItem value="rejected">Rejected</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="new-priority">Priority</Label>
                        <Select value={newJob.priority} onValueChange={(value: TrackedJob["priority"]) => setNewJob({...newJob, priority: value})}>
                          <SelectTrigger data-testid="select-new-priority">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="low">Low</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="new-notes">Notes</Label>
                      <Textarea
                        id="new-notes"
                        value={newJob.notes || ""}
                        onChange={(e) => setNewJob({...newJob, notes: e.target.value})}
                        placeholder="Add any notes about this application..."
                        data-testid="textarea-new-notes"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={addManualJob} data-testid="button-save-job">
                        Save Job
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => {
                          setIsAddingJob(false);
                          setNewJob({ status: "pending", priority: "medium" });
                        }}
                        data-testid="button-cancel-add-job"
                      >
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Tracked Jobs List */}
              {trackedJobs.length === 0 ? (
                <div className="text-center py-12">
                  <BookmarkPlus className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    No Applications Tracked
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-6">
                    Start tracking your job applications to stay organized
                  </p>
                  <Button onClick={() => setIsAddingJob(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Your First Job
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {trackedJobs.map((job) => (
                    <div key={job.id} className="border rounded-lg p-4" data-testid={`tracked-job-${job.id}`}>
                      <div className="flex justify-between items-start mb-3">
                        <div className="space-y-1">
                          <h3 className="font-semibold text-lg">{job.jobTitle}</h3>
                          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                            <span className="flex items-center gap-1">
                              <Building className="w-4 h-4" />
                              {job.company}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {job.location}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              Applied: {job.appliedDate}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Star className={`w-4 h-4 ${getPriorityColor(job.priority)}`} />
                          <Badge className={getStatusColor(job.status)}>
                            {job.status}
                          </Badge>
                        </div>
                      </div>
                      
                      {job.notes && (
                        <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">{job.notes}</p>
                      )}
                      
                      <div className="flex flex-wrap gap-2">
                        <Select value={job.status} onValueChange={(status: TrackedJob["status"]) => updateJobStatus(job.id, status)}>
                          <SelectTrigger className="w-32" data-testid={`select-status-${job.id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="applied">Applied</SelectItem>
                            <SelectItem value="interview">Interview</SelectItem>
                            <SelectItem value="offer">Offer</SelectItem>
                            <SelectItem value="rejected">Rejected</SelectItem>
                          </SelectContent>
                        </Select>
                        
                        {job.jobUrl && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => window.open(job.jobUrl, '_blank')}
                            data-testid={`button-view-tracked-job-${job.id}`}
                          >
                            <ExternalLink className="w-4 h-4 mr-1" />
                            View Job
                          </Button>
                        )}
                        
                        <Button 
                          size="sm" 
                          variant="destructive"
                          onClick={() => deleteJob(job.id)}
                          data-testid={`button-delete-job-${job.id}`}
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Statistics */}
          {trackedJobs.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Application Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {["pending", "applied", "interview", "offer", "rejected"].map((status) => {
                    const count = trackedJobs.filter(job => job.status === status).length;
                    return (
                      <div key={status} className="text-center">
                        <div className="text-2xl font-bold">{count}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 capitalize">{status}</div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}