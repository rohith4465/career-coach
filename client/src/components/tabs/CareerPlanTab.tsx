import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { ExternalLink, Clock, BookOpen, CheckCircle, Calendar, Target } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ResumeChecklistDownload from "../ResumeChecklistDownload";
import MotivationalQuotes from "../MotivationalQuotes";

interface CareerPlanTabProps {
  resumeId: string;
  targetRole?: string;
}

export default function CareerPlanTab({ resumeId, targetRole }: CareerPlanTabProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTimeframe, setSelectedTimeframe] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('weekly');
  const [testRole, setTestRole] = useState<string>(targetRole || 'professional');

  // Fetch enhanced career plan
  const { data: careerPlan, isLoading: isLoadingPlan } = useQuery({
    queryKey: ['/api/enhanced-career-plan', resumeId, testRole],
    enabled: !!resumeId
  });

  // Fetch course progress
  const { data: courseProgress } = useQuery({
    queryKey: ['/api/course-progress'],
    enabled: !!resumeId
  });

  // Fetch learning checklists
  const { data: checklists } = useQuery({
    queryKey: ['/api/learning-checklists', selectedTimeframe],
    enabled: !!resumeId
  });

  // Mark course as completed
  const completeCourse = useMutation({
    mutationFn: async (courseId: string) => {
      return apiRequest(`/api/course-progress/${courseId}`, 'PATCH', { 
        completed: true, 
        completedAt: new Date() 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/course-progress'] });
      toast({
        title: "Course Completed!",
        description: "Your resume will be updated with new skills.",
      });
    }
  });

  // Update checklist item
  const updateChecklist = useMutation({
    mutationFn: async ({ id, completed }: { id: string, completed: boolean }) => {
      return apiRequest(`/api/learning-checklists/${id}`, 'PATCH', { completed });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/learning-checklists'] });
      toast({
        title: "Progress Updated",
        description: "Your learning progress has been saved.",
      });
    }
  });

  if (isLoadingPlan) {
    return (
      <div className="space-y-6" data-testid="career-plan-loading">
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Target className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
            Generating Career Plan...
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Creating your personalized 90-day roadmap with AI coaching
          </p>
          <div className="w-16 h-1 bg-gray-200 dark:bg-gray-700 mx-auto rounded-full">
            <div className="w-8 h-1 bg-primary rounded-full animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!careerPlan) {
    return (
      <div className="text-center py-12" data-testid="career-plan-empty">
        <Target className="w-16 h-16 mx-auto text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Career Plan: Ready to Generate
        </h3>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Your personalized 90-day roadmap with structured learning timelines
        </p>
        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg max-w-md mx-auto">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Complete analysis and coaching steps to unlock your full career development plan.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="career-plan-tab">
      {/* Role Selection Test Buttons */}
      <div className="flex flex-wrap gap-2 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
        <p className="text-sm text-yellow-800 dark:text-yellow-200 mr-4">Test Dynamic Career Plans:</p>
        <Button 
          size="sm" 
          variant={testRole === 'lawyer' ? 'default' : 'outline'}
          onClick={() => setTestRole('lawyer')}
        >
          Lawyer
        </Button>
        <Button 
          size="sm" 
          variant={testRole === 'full-stack-developer' ? 'default' : 'outline'}
          onClick={() => setTestRole('full-stack-developer')}
        >
          Full Stack Developer
        </Button>
        <Button 
          size="sm" 
          variant={testRole === 'professional' ? 'default' : 'outline'}
          onClick={() => setTestRole('professional')}
        >
          Generic Professional
        </Button>
      </div>

      {/* Dynamic Career Plan Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-6 rounded-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Dynamic Career Plan: {(careerPlan as any)?.target_analysis?.role || (careerPlan as any)?.targetRole?.replace('-', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) || 'Professional Development'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Personalized roadmap based on your resume analysis, ATS score, and career coaching insights
            </p>
            {(careerPlan as any)?.target_analysis && (
              <div className="flex gap-4 mt-2 text-sm text-gray-600 dark:text-gray-400">
                <span>Fit: {(careerPlan as any).target_analysis.fit_percentage}%</span>
                <span>Distance: {(careerPlan as any).target_analysis.domain_distance}</span>
                <span>License: {(careerPlan as any).target_analysis.license_requirements}</span>
              </div>
            )}
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {(careerPlan as any)?.current_assessment?.readiness_score || (careerPlan as any)?.readinessScore || 0}%
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {(careerPlan as any)?.current_assessment?.tier || 'Readiness Score'}
            </div>
            <Progress value={(careerPlan as any)?.current_assessment?.readiness_score || (careerPlan as any)?.readinessScore || 0} className="w-32 mt-2" />
          </div>
        </div>
      </div>

      <Tabs defaultValue="timeline" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="timeline">Learning Timeline</TabsTrigger>
          <TabsTrigger value="courses">Courses & Resources</TabsTrigger>
          <TabsTrigger value="projects">Portfolio Projects</TabsTrigger>
          <TabsTrigger value="progress">Progress Tracking</TabsTrigger>
        </TabsList>

        {/* Dynamic Timeline Tab */}
        <TabsContent value="timeline" className="space-y-6">
          {/* Current Assessment & Market Position */}
          {(careerPlan as any)?.current_assessment && (
            <Card className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  Current Standing Assessment
                </CardTitle>
              </CardHeader>
              <CardContent className="grid md:grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {(careerPlan as any).current_assessment.readiness_score}%
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    {(careerPlan as any).current_assessment.tier}
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Key Strengths</h4>
                  <ul className="text-sm space-y-1">
                    {(careerPlan as any).current_assessment.key_strengths?.slice(0, 3).map((strength: string, i: number) => (
                      <li key={i} className="text-green-600 dark:text-green-400 flex items-center gap-2">
                        <CheckCircle className="w-4 h-4" />
                        {strength}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-2">Critical Gaps</h4>
                  <ul className="text-sm space-y-1">
                    {(careerPlan as any).current_assessment.critical_gaps?.slice(0, 3).map((gap: string, i: number) => (
                      <li key={i} className="text-orange-600 dark:text-orange-400 flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        {gap}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Dynamic Career Tracks or Fallback Roadmap */}
          <div className="grid gap-6">
            {(careerPlan as any)?.career_tracks ? (
              // New dynamic career tracks format
              (careerPlan as any).career_tracks.map((track: any, trackIndex: number) => (
                <Card key={trackIndex} className="border-l-4 border-l-blue-500">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Calendar className="w-5 h-5" />
                        {track.name}
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{track.timeline}</Badge>
                        <Badge variant="outline">{track.difficulty} difficulty</Badge>
                        <Badge variant="outline">{track.success_probability}% success</Badge>
                      </div>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {track.milestones?.map((milestone: any, i: number) => (
                      <div key={i} className="border-l-4 border-gray-300 pl-4">
                        <h4 className="font-semibold mb-2">
                          Month {milestone.month} - {milestone.title}
                        </h4>
                        
                        <div className="mb-3">
                          <h5 className="font-medium mb-1">Deliverables:</h5>
                          <ul className="space-y-1">
                            {milestone.deliverables?.map((deliverable: string, j: number) => (
                              <li key={j} className="text-sm flex items-start gap-2">
                                <CheckCircle className="w-4 h-4 mt-0.5 text-green-500 flex-shrink-0" />
                                {deliverable}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <h5 className="font-medium mb-1">Success Metrics:</h5>
                          <ul className="space-y-1">
                            {milestone.success_metrics?.map((metric: string, k: number) => (
                              <li key={k} className="text-sm flex items-start gap-2">
                                <Target className="w-4 h-4 mt-0.5 text-blue-500 flex-shrink-0" />
                                {metric}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                    
                    {track.resources && (
                      <div>
                        <h4 className="font-semibold mb-2">Learning Resources:</h4>
                        <div className="space-y-2">
                          {track.resources.map((resource: any, index: number) => (
                            <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                              <Badge variant="outline">{resource.type}</Badge>
                              <Badge variant={resource.priority === 'High' ? 'destructive' : 'secondary'}>
                                {resource.priority}
                              </Badge>
                              <span className="text-sm font-medium">{resource.title}</span>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => window.open(resource.url, '_blank')}
                                className="ml-auto"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            ) : (
              // Fallback to old roadmap format
              (careerPlan as any)?.roadmap && Object.entries((careerPlan as any).roadmap).map(([monthKey, monthData]: [string, any]) => (
                <Card key={monthKey} className="border-l-4 border-l-blue-500">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="w-5 h-5" />
                      {monthData.title} ({monthKey.replace('month', 'Month ')})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-semibold mb-2">Tasks to Complete:</h4>
                      <ul className="space-y-2">
                        {monthData.tasks?.map((task: string, index: number) => (
                          <li key={index} className="flex items-start gap-2">
                            <CheckCircle className="w-4 h-4 mt-0.5 text-gray-400" />
                            <span className="text-sm">{task}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    <div>
                      <h4 className="font-semibold mb-2">Learning Resources:</h4>
                      <div className="space-y-2">
                        {monthData.resources?.map((resource: any, index: number) => (
                          <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                            <Badge variant="outline">{resource.type}</Badge>
                            <span className="text-sm font-medium">{resource.title}</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => window.open(resource.url, '_blank')}
                              className="ml-auto"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Courses Tab */}
        <TabsContent value="courses" className="space-y-6">
          <div className="grid gap-4">
            {(careerPlan as any)?.roadmap && Object.entries((careerPlan as any).roadmap).map(([monthKey, monthData]: [string, any]) => (
              monthData.resources?.map((resource: any, index: number) => (
                <Card key={`${monthKey}-${index}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="font-semibold">{resource.title}</h3>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary">{resource.type}</Badge>
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {monthData.title}
                          </span>
                        </div>
                      </div>
                      <Button
                        onClick={() => window.open(resource.url, '_blank')}
                        data-testid={`button-open-course-${index}`}
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Open Course
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )).flat()}
          </div>
        </TabsContent>

        {/* Portfolio Projects Tab */}
        <TabsContent value="projects" className="space-y-6">
          <div className="grid gap-4">
            {(careerPlan as any)?.skills?.gaps?.map((skill: string, index: number) => (
              <Card key={index}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">Build a {skill} Project</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Create a portfolio project to demonstrate your {skill} skills
                      </p>
                    </div>
                    <Badge variant="outline">Skill Gap</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Progress Tracking Tab */}
        <TabsContent value="progress" className="space-y-6">
          {/* Resume Checklist Download Component */}
          <ResumeChecklistDownload 
            courseId="career-planning"
            courseName="Career Planning & Development"
            onComplete={() => {
              toast({
                title: "Checklist Downloaded!",
                description: "Your personalized resume checklist is ready for review.",
              });
            }}
          />

          <Card>
            <CardHeader>
              <CardTitle>Skills Assessment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Current Skills:</h4>
                <div className="flex flex-wrap gap-2">
                  {Array.isArray((careerPlan as any)?.skills?.current) ? 
                    (careerPlan as any).skills.current.map((skill: string, index: number) => (
                      <Badge key={index} variant="default">{skill}</Badge>
                    )) : 
                    <span className="text-sm text-gray-500">Loading skills...</span>
                  }
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Skills to Learn:</h4>
                <div className="flex flex-wrap gap-2">
                  {Array.isArray((careerPlan as any)?.skills?.gaps) ? 
                    (careerPlan as any).skills.gaps.map((skill: string, index: number) => (
                      <Badge key={index} variant="outline">{skill}</Badge>
                    )) : 
                    <span className="text-sm text-gray-500">Loading skill gaps...</span>
                  }
                </div>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Time to Career Ready:</h4>
                <div className="text-lg font-medium text-blue-600 dark:text-blue-400">
                  {(careerPlan as any)?.timeToReady || 'Calculating...'}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}