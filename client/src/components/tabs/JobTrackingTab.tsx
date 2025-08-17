import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Search, 
  Plus, 
  MapPin, 
  Building, 
  Calendar, 
  DollarSign,
  ExternalLink,
  Filter,
  Bookmark,
  Clock,
  CheckCircle,
  XCircle
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";

interface JobApplication {
  id: string;
  jobTitle: string;
  company: string;
  location: string;
  salary?: string;
  status: 'applied' | 'interview' | 'offer' | 'rejected' | 'saved';
  appliedDate: string;
  jobUrl?: string;
  notes?: string;
  source: string; // LinkedIn, Naukri, Company website, etc.
}

interface JobTrackingTabProps {
  resumeId: string;
}

export function JobTrackingTab({ resumeId }: JobTrackingTabProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showAddJob, setShowAddJob] = useState(false);
  const queryClient = useQueryClient();

  // Fetch job applications
  const { data: applications = [], isLoading } = useQuery({
    queryKey: ['/api/job-applications', resumeId],
    queryFn: () => apiRequest(`/api/job-applications?resumeId=${resumeId}`),
  });

  // Add job application mutation
  const addJobMutation = useMutation({
    mutationFn: (jobData: Partial<JobApplication>) => 
      apiRequest('/api/job-applications', {
        method: 'POST',
        body: JSON.stringify({ ...jobData, resumeId })
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/job-applications'] });
      setShowAddJob(false);
    }
  });

  // Update job status mutation
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/api/job-applications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/job-applications'] });
    }
  });

  const filteredApplications = applications.filter((app: JobApplication) => {
    const matchesSearch = app.jobTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.company.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLocation = !locationFilter || app.location.toLowerCase().includes(locationFilter.toLowerCase());
    const matchesStatus = !statusFilter || app.status === statusFilter;
    
    return matchesSearch && matchesLocation && matchesStatus;
  });

  const statusCounts = applications.reduce((acc: Record<string, number>, app: JobApplication) => {
    acc[app.status] = (acc[app.status] || 0) + 1;
    return acc;
  }, {});

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'applied': return <Clock className="h-4 w-4 text-blue-500" />;
      case 'interview': return <Calendar className="h-4 w-4 text-yellow-500" />;
      case 'offer': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'rejected': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'saved': return <Bookmark className="h-4 w-4 text-gray-500" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'applied': return 'bg-blue-100 text-blue-800';
      case 'interview': return 'bg-yellow-100 text-yellow-800';
      case 'offer': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'saved': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading job applications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="job-tracking-tab">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Job Applications</h2>
          <p className="text-gray-600">Track and manage your job search progress</p>
        </div>
        <Button onClick={() => setShowAddJob(true)} data-testid="button-add-job">
          <Plus className="mr-2 h-4 w-4" />
          Add Application
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Applied', status: 'applied', count: statusCounts.applied || 0 },
          { label: 'Interviews', status: 'interview', count: statusCounts.interview || 0 },
          { label: 'Offers', status: 'offer', count: statusCounts.offer || 0 },
          { label: 'Rejected', status: 'rejected', count: statusCounts.rejected || 0 },
          { label: 'Saved', status: 'saved', count: statusCounts.saved || 0 }
        ].map((stat) => (
          <Card key={stat.status}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.count}</p>
                </div>
                {getStatusIcon(stat.status)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by job title or company..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-jobs"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={locationFilter} onValueChange={setLocationFilter}>
                <SelectTrigger className="w-40" data-testid="select-location-filter">
                  <SelectValue placeholder="Location" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Locations</SelectItem>
                  <SelectItem value="bangalore">Bangalore</SelectItem>
                  <SelectItem value="mumbai">Mumbai</SelectItem>
                  <SelectItem value="delhi">Delhi</SelectItem>
                  <SelectItem value="hyderabad">Hyderabad</SelectItem>
                  <SelectItem value="remote">Remote</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40" data-testid="select-status-filter">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Status</SelectItem>
                  <SelectItem value="saved">Saved</SelectItem>
                  <SelectItem value="applied">Applied</SelectItem>
                  <SelectItem value="interview">Interview</SelectItem>
                  <SelectItem value="offer">Offer</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Job Applications List */}
      <div className="space-y-4">
        {filteredApplications.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Search className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No applications found</h3>
              <p className="text-gray-600 mb-4">
                {applications.length === 0 
                  ? "Start tracking your job applications to see your progress here."
                  : "Try adjusting your search filters."
                }
              </p>
              <Button onClick={() => setShowAddJob(true)} data-testid="button-add-first-job">
                Add Your First Application
              </Button>
            </CardContent>
          </Card>
        ) : (
          filteredApplications.map((application: JobApplication) => (
            <Card key={application.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900" data-testid={`job-title-${application.id}`}>
                          {application.jobTitle}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                          <div className="flex items-center gap-1">
                            <Building className="h-4 w-4" />
                            {application.company}
                          </div>
                          <div className="flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            {application.location}
                          </div>
                          {application.salary && (
                            <div className="flex items-center gap-1">
                              <DollarSign className="h-4 w-4" />
                              {application.salary}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <Badge className={getStatusColor(application.status)}>
                          {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
                        </Badge>
                        {application.jobUrl && (
                          <Button variant="ghost" size="sm" asChild>
                            <a 
                              href={application.jobUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              data-testid={`link-job-${application.id}`}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between mt-4">
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span>Applied: {new Date(application.appliedDate).toLocaleDateString()}</span>
                        <span>Source: {application.source}</span>
                      </div>
                      
                      <div className="flex gap-2">
                        <Select 
                          value={application.status} 
                          onValueChange={(status) => updateStatusMutation.mutate({ id: application.id, status })}
                        >
                          <SelectTrigger className="w-32" data-testid={`select-status-${application.id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="saved">Saved</SelectItem>
                            <SelectItem value="applied">Applied</SelectItem>
                            <SelectItem value="interview">Interview</SelectItem>
                            <SelectItem value="offer">Offer</SelectItem>
                            <SelectItem value="rejected">Rejected</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {application.notes && (
                      <div className="mt-3 p-3 bg-gray-50 rounded-md">
                        <p className="text-sm text-gray-700">{application.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add Job Modal Placeholder */}
      {showAddJob && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>Add Job Application</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-600">Quick add form coming soon...</p>
              <div className="flex gap-2">
                <Button onClick={() => setShowAddJob(false)} variant="outline">
                  Cancel
                </Button>
                <Button onClick={() => setShowAddJob(false)}>
                  Add Sample Jobs
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}