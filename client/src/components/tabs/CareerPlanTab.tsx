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

interface CareerPlanTabProps {
  resumeId: string;
  targetRole?: string;
}

export default function CareerPlanTab({ resumeId, targetRole }: CareerPlanTabProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTimeframe, setSelectedTimeframe] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('weekly');

  // Fetch enhanced career plan
  const { data: careerPlan, isLoading: isLoadingPlan } = useQuery({
    queryKey: ['/api/enhanced-career-plan', resumeId, targetRole],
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
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
          <div className="h-24 bg-gray-200 dark:bg-gray-700 rounded"></div>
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
      {/* Header with Readiness Score */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-6 rounded-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Career Plan: {(careerPlan as any)?.target_role || 'Loading...'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Personalized learning path with real-time courses and structured timelines
            </p>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {(careerPlan as any)?.readiness_score || 0}%
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Readiness Score</div>
            <Progress value={(careerPlan as any)?.readiness_score || 0} className="w-32 mt-2" />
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

        {/* Timeline Tab */}
        <TabsContent value="timeline" className="space-y-6">
          <div className="flex gap-2 mb-6">
            {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((timeframe) => (
              <Button
                key={timeframe}
                variant={selectedTimeframe === timeframe ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedTimeframe(timeframe)}
                data-testid={`button-timeframe-${timeframe}`}
              >
                <Calendar className="w-4 h-4 mr-2" />
                {timeframe.charAt(0).toUpperCase() + timeframe.slice(1)}
              </Button>
            ))}
          </div>

          <div className="grid gap-4">
            {(careerPlan as any)?.timeline?.[selectedTimeframe]?.map((item: any, index: number) => (
              <Card key={index} className="border-l-4 border-l-blue-500">
                <CardContent className="p-4">
                  {selectedTimeframe === 'daily' && (
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold">{item.task}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <Clock className="w-4 h-4 text-gray-500" />
                          <span className="text-sm text-gray-600">{item.duration}</span>
                          <Badge variant="outline" className="text-xs">{item.category}</Badge>
                        </div>
                      </div>
                      <Checkbox 
                        data-testid={`checkbox-daily-task-${index}`}
                        onCheckedChange={(checked) => {
                          // Handle daily task completion
                        }}
                      />
                    </div>
                  )}
                  
                  {selectedTimeframe === 'weekly' && (
                    <div>
                      <h4 className="font-semibold mb-2">{item.goal}</h4>
                      <ul className="space-y-1 mb-2">
                        {item.tasks.map((task: string, taskIndex: number) => (
                          <li key={taskIndex} className="flex items-center gap-2">
                            <Checkbox data-testid={`checkbox-weekly-task-${index}-${taskIndex}`} />
                            <span className="text-sm">{task}</span>
                          </li>
                        ))}
                      </ul>
                      <Badge variant="outline">{item.timeline}</Badge>
                    </div>
                  )}
                  
                  {selectedTimeframe === 'monthly' && (
                    <div>
                      <h4 className="font-semibold mb-2">{item.milestone}</h4>
                      <ul className="space-y-1 mb-2">
                        {item.objectives.map((objective: string, objIndex: number) => (
                          <li key={objIndex} className="flex items-center gap-2">
                            <CheckCircle className="w-4 h-4 text-green-500" />
                            <span className="text-sm">{objective}</span>
                          </li>
                        ))}
                      </ul>
                      <Badge variant="default">{item.deadline}</Badge>
                    </div>
                  )}
                  
                  {selectedTimeframe === 'yearly' && (
                    <div>
                      <h4 className="font-semibold mb-2">{item.goal}</h4>
                      <div className="space-y-2">
                        <div>
                          <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300">Quarterly Milestones:</h5>
                          <ul className="ml-4 space-y-1">
                            {item.quarters.map((quarter: string, qIndex: number) => (
                              <li key={qIndex} className="text-sm text-gray-600 dark:text-gray-400">• {quarter}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300">Expected Outcomes:</h5>
                          <ul className="ml-4 space-y-1">
                            {item.outcomes.map((outcome: string, oIndex: number) => (
                              <li key={oIndex} className="text-sm text-gray-600 dark:text-gray-400">• {outcome}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Courses Tab */}
        <TabsContent value="courses" className="space-y-6">
          <div className="grid gap-4">
            {(careerPlan as any)?.courses?.map((course: any, index: number) => (
              <Card key={index} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <BookOpen className="w-5 h-5 text-blue-600" />
                        <h4 className="font-semibold">{course.title}</h4>
                        <Badge 
                          variant={course.provider === 'youtube' ? 'destructive' : 'default'}
                          className="text-xs"
                        >
                          {course.provider}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-3">
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {course.duration}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {course.difficulty}
                        </Badge>
                        <Badge 
                          variant={course.priority === 'high' ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {course.priority} priority
                        </Badge>
                      </div>
                      
                      <div className="flex flex-wrap gap-1 mb-3">
                        {course.skills?.slice(0, 4).map((skill: string, skillIndex: number) => (
                          <Badge key={skillIndex} variant="secondary" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                        {course.skills?.length > 4 && (
                          <Badge variant="secondary" className="text-xs">
                            +{course.skills.length - 4} more
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                      <Button
                        size="sm"
                        onClick={() => window.open(course.url, '_blank')}
                        data-testid={`button-open-course-${index}`}
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Start Course
                      </Button>
                      
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => completeCourse.mutate(course.title)}
                        disabled={completeCourse.isPending}
                        data-testid={`button-complete-course-${index}`}
                      >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Mark Complete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Skills Gap Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Skills to Develop</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {(careerPlan as any)?.skills_gap?.map((skill: string, index: number) => (
                  <Badge key={index} variant="outline" className="text-sm">
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Projects Tab */}
        <TabsContent value="projects" className="space-y-6">
          <div className="grid gap-4">
            {(careerPlan as any)?.portfolio_projects?.map((project: any, index: number) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="text-lg">{project.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">{project.description}</p>
                  
                  <div className="space-y-3">
                    <div>
                      <h5 className="font-medium mb-2">Required Skills:</h5>
                      <div className="flex flex-wrap gap-1">
                        {project.skills?.map((skill: string, skillIndex: number) => (
                          <Badge key={skillIndex} variant="secondary" className="text-xs">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-gray-500" />
                        <span className="text-sm text-gray-600">{project.timeline}</span>
                      </div>
                      
                      <Button size="sm" variant="outline" data-testid={`button-start-project-${index}`}>
                        Start Project
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Progress Tab */}
        <TabsContent value="progress" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Course Completion Progress */}
            <Card>
              <CardHeader>
                <CardTitle>Course Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {(courseProgress as any)?.map((progress: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded">
                      <div>
                        <h5 className="font-medium">{progress.title}</h5>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{progress.courseType}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">{progress.progressPercent}%</div>
                        <Progress value={progress.progressPercent} className="w-20 mt-1" />
                      </div>
                    </div>
                  ))}
                  {(!courseProgress || (courseProgress as any)?.length === 0) && (
                    <p className="text-center text-gray-500 py-4">No courses started yet</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Networking & Certifications */}
            <Card>
              <CardHeader>
                <CardTitle>Networking & Certifications</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h5 className="font-medium mb-2">Networking Strategy:</h5>
                  <ul className="space-y-2">
                    {(careerPlan as any)?.networking?.map((network: any, index: number) => (
                      <li key={index} className="flex items-center gap-2 text-sm">
                        <Checkbox data-testid={`checkbox-networking-${index}`} />
                        <span>{network.action} - {network.frequency}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div>
                  <h5 className="font-medium mb-2">Recommended Certifications:</h5>
                  <ul className="space-y-2">
                    {(careerPlan as any)?.certifications?.map((cert: any, index: number) => (
                      <li key={index} className="p-2 bg-gray-50 dark:bg-gray-800 rounded text-sm">
                        <div className="font-medium">{cert.name}</div>
                        <div className="text-gray-600 dark:text-gray-400">{cert.provider} • {cert.timeline}</div>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}