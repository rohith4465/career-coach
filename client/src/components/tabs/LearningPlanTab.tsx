import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  BookOpen, 
  Clock, 
  Target, 
  CheckCircle2, 
  PlayCircle,
  ExternalLink,
  Star,
  Lightbulb,
  Rocket,
  TrendingUp,
  Users,
  Award
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { PersonalizedLearningPlan, LearningModule, LearningResource } from "@shared/schema";

interface LearningPlanTabProps {
  resumeId: string;
}

export function LearningPlanTab({ resumeId }: LearningPlanTabProps) {
  const [selectedSkillLevel, setSelectedSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [targetRole, setTargetRole] = useState('');
  const [showPlanGenerator, setShowPlanGenerator] = useState(true);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Query for existing learning plan
  const { data: learningPlan, isLoading } = useQuery<PersonalizedLearningPlan>({
    queryKey: ['/api/learning-plan', resumeId],
    enabled: !!resumeId,
  });

  // Mutation to generate learning plan
  const generatePlanMutation = useMutation({
    mutationFn: async (planRequest: any) => {
      const response = await apiRequest('/api/generate-learning-plan', 'POST', {
        resumeId,
        targetRole,
        skillLevel: selectedSkillLevel,
        learningStyle: ['Visual', 'Interactive'],
        timeCommitment: '10 hours/week',
        requestId: crypto.randomUUID()
      });
      return response;
    },
    onSuccess: (response: any) => {
      queryClient.setQueryData(['/api/learning-plan', resumeId], response.learningPlan);
      setShowPlanGenerator(false);
      toast({
        title: "Learning Plan Generated!",
        description: "Your personalized career development plan is ready.",
      });
    },
    onError: (error) => {
      toast({
        title: "Generation Failed",
        description: "Failed to generate learning plan. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Mutation to update progress
  const updateProgressMutation = useMutation({
    mutationFn: async ({ moduleTitle, isCompleted }: { moduleTitle: string; isCompleted: boolean }) => {
      return apiRequest('/api/learning-progress', 'POST', {
        planId: learningPlan?.id,
        moduleTitle,
        isCompleted,
        completedAt: isCompleted ? new Date().toISOString() : null
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/learning-plan', resumeId] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12" data-testid="loading-learning-plan">
        <div className="text-center">
          <BookOpen className="mx-auto h-8 w-8 animate-spin text-blue-500" />
          <p className="mt-2 text-sm text-muted-foreground">Loading your learning plan...</p>
        </div>
      </div>
    );
  }

  if (!learningPlan && showPlanGenerator) {
    return (
      <div className="space-y-6" data-testid="learning-plan-generator">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-blue-500" />
              Generate Your Personalized Learning Plan
            </CardTitle>
            <CardDescription>
              Get AI-powered career development recommendations based on your resume and career goals
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="target-role">Target Role (Optional)</Label>
                <Textarea
                  id="target-role"
                  placeholder="e.g., Senior Full Stack Developer, Data Scientist, Product Manager..."
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  data-testid="input-target-role"
                />
              </div>
              <div className="space-y-2">
                <Label>Current Skill Level</Label>
                <Select value={selectedSkillLevel} onValueChange={(value: any) => setSelectedSkillLevel(value)}>
                  <SelectTrigger data-testid="select-skill-level">
                    <SelectValue placeholder="Select your skill level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <Button 
              onClick={() => generatePlanMutation.mutate({})}
              disabled={generatePlanMutation.isPending}
              className="w-full"
              data-testid="button-generate-plan"
            >
              {generatePlanMutation.isPending ? (
                <>
                  <Rocket className="mr-2 h-4 w-4 animate-spin" />
                  Generating Your Plan...
                </>
              ) : (
                <>
                  <Rocket className="mr-2 h-4 w-4" />
                  Generate Learning Plan
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!learningPlan) {
    return (
      <div className="text-center py-12" data-testid="no-learning-plan">
        <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">No Learning Plan Available</h3>
        <p className="text-muted-foreground mb-4">Generate a personalized learning plan to advance your career.</p>
        <Button onClick={() => setShowPlanGenerator(true)} data-testid="button-create-plan">
          Create Learning Plan
        </Button>
      </div>
    );
  }

  const completedModules = learningPlan.modules?.filter(m => m.isCompleted).length || 0;
  const progressPercentage = Math.round((completedModules / (learningPlan.modules?.length || 1)) * 100);

  return (
    <div className="space-y-6" data-testid="learning-plan-display">
      {/* Plan Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-500" />
                {learningPlan.title}
              </CardTitle>
              <CardDescription className="mt-2">
                {learningPlan.description}
              </CardDescription>
            </div>
            <Badge variant="outline" className="ml-4">
              {learningPlan.skillLevel}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-500">{learningPlan.modules?.length || 0}</div>
              <div className="text-sm text-muted-foreground">Modules</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-500">{learningPlan.totalResources || 0}</div>
              <div className="text-sm text-muted-foreground">Resources</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-500">{learningPlan.freeResourcesCount || 0}</div>
              <div className="text-sm text-muted-foreground">Free</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-500">{learningPlan.estimatedDuration || "N/A"}</div>
              <div className="text-sm text-muted-foreground">Duration</div>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Progress</span>
              <span>{completedModules}/{learningPlan.modules?.length || 0} modules</span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Skill Gaps */}
      {learningPlan.skillGaps?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-orange-500" />
              Key Skill Gaps to Address
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {learningPlan.skillGaps?.map((skill, index) => (
                <Badge key={index} variant="secondary" data-testid={`skill-gap-${index}`}>
                  {skill}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Learning Modules */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <BookOpen className="h-5 w-5" />
          Learning Modules
        </h3>
        
        {learningPlan?.modules?.map((module, index) => (
          <ModuleCard 
            key={module.id}
            module={module}
            index={index}
            onToggleComplete={(isCompleted) => 
              updateProgressMutation.mutate({ moduleTitle: module.title, isCompleted })
            }
            isUpdating={updateProgressMutation.isPending}
          />
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button 
          variant="outline" 
          onClick={() => setShowPlanGenerator(true)}
          data-testid="button-regenerate-plan"
        >
          <Rocket className="mr-2 h-4 w-4" />
          Generate New Plan
        </Button>
      </div>
    </div>
  );
}

interface ModuleCardProps {
  module: LearningModule;
  index: number;
  onToggleComplete: (isCompleted: boolean) => void;
  isUpdating: boolean;
}

function ModuleCard({ module, index, onToggleComplete, isUpdating }: ModuleCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <Card className={`transition-all ${module.isCompleted ? 'border-green-200 bg-green-50/30' : ''}`}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 font-semibold text-sm">
                {index + 1}
              </div>
              <div className="flex-1">
                <CardTitle className="text-lg">{module.title}</CardTitle>
                <CardDescription className="mt-1">
                  {module.description}
                </CardDescription>
              </div>
            </div>
            
            <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {module.estimatedTime}
              </div>
              <div className="flex items-center gap-1">
                <BookOpen className="h-4 w-4" />
                {module.resources.length} resources
              </div>
              <div className="flex items-center gap-1">
                <Award className="h-4 w-4" />
                {module.assessments.length} assessments
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant={module.isCompleted ? "default" : "outline"}
              size="sm"
              onClick={() => onToggleComplete(!module.isCompleted)}
              disabled={isUpdating}
              data-testid={`button-toggle-module-${index}`}
            >
              <CheckCircle2 className="mr-2 h-4 w-4" />
              {module.isCompleted ? 'Completed' : 'Mark Complete'}
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              data-testid={`button-expand-module-${index}`}
            >
              {isExpanded ? 'Collapse' : 'Expand'}
            </Button>
          </div>
        </div>
      </CardHeader>
      
      {isExpanded && (
        <CardContent>
          {/* Skills */}
          <div className="mb-6">
            <h4 className="font-semibold mb-2">Skills You'll Learn</h4>
            <div className="flex flex-wrap gap-2">
              {module.skills.map((skill, index) => (
                <Badge key={index} variant="outline" data-testid={`skill-${index}`}>
                  {skill}
                </Badge>
              ))}
            </div>
          </div>

          {/* Resources */}
          <div className="mb-6">
            <h4 className="font-semibold mb-2">Learning Resources</h4>
            <div className="grid gap-3">
              {module.resources.map((resource, index) => (
                <ResourceCard key={index} resource={resource} index={index} />
              ))}
            </div>
          </div>

          {/* Assessments */}
          {module.assessments.length > 0 && (
            <div>
              <h4 className="font-semibold mb-2">Assessments & Projects</h4>
              <div className="grid gap-3">
                {module.assessments.map((assessment, index) => (
                  <Card key={index} className="p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h5 className="font-medium">{assessment.title}</h5>
                        <p className="text-sm text-muted-foreground mt-1">
                          {assessment.description}
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span>📝 {assessment.type}</span>
                          <span>⏱️ {assessment.estimatedTime}</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

interface ResourceCardProps {
  resource: LearningResource;
  index: number;
}

function ResourceCard({ resource, index }: ResourceCardProps) {
  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'video': return <PlayCircle className="h-4 w-4" />;
      case 'course': return <BookOpen className="h-4 w-4" />;
      case 'article': return <ExternalLink className="h-4 w-4" />;
      default: return <ExternalLink className="h-4 w-4" />;
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'text-green-600 bg-green-100';
      case 'intermediate': return 'text-orange-600 bg-orange-100';
      case 'advanced': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <Card className="p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            {getResourceIcon(resource.type)}
            <h5 className="font-medium">{resource.title}</h5>
            {resource.isFree && (
              <Badge variant="secondary" className="text-xs bg-green-100 text-green-700">
                FREE
              </Badge>
            )}
          </div>
          
          <p className="text-sm text-muted-foreground mb-3">
            {resource.description}
          </p>
          
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              {resource.platform}
            </span>
            {resource.duration && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {resource.duration}
              </span>
            )}
            <Badge 
              variant="outline" 
              className={`text-xs ${getDifficultyColor(resource.difficulty)}`}
            >
              {resource.difficulty}
            </Badge>
            {resource.rating && (
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                {resource.rating}
              </span>
            )}
          </div>
        </div>
        
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => window.open(resource.url, '_blank')}
          data-testid={`button-open-resource-${index}`}
        >
          <ExternalLink className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  );
}