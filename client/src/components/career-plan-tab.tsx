import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type { UseResumeAnalyzerReturn } from "@/hooks/use-resume-analyzer";

interface CareerPlanTabProps {
  analyzer: UseResumeAnalyzerReturn;
}

export default function CareerPlanTab({ analyzer }: CareerPlanTabProps) {
  const { careerPlan, isPlanning } = analyzer;

  if (isPlanning) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!careerPlan) {
    return (
      <div className="text-center py-12">
        <i className="fas fa-map text-6xl text-gray-300 mb-4"></i>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Career Plan Not Ready</h3>
        <p className="text-gray-600 mb-6">Complete the analysis first, then click "Career Plan" to get your personalized 90-day roadmap</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Target Role Summary */}
      <Card className="bg-gradient-to-r from-green-50 to-teal-50 border-green-200">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-3" data-testid="heading-target-role">
            <i className="fas fa-bullseye text-green-500 mr-2"></i>Target Role
          </h3>
          <h4 className="text-xl font-bold text-gray-900 mb-2" data-testid="text-target-role">{careerPlan.target_role}</h4>
          <p className="text-gray-700" data-testid="text-fit-summary">{careerPlan.fit_summary}</p>
        </CardContent>
      </Card>

      {/* 90-Day Timeline */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-timeline">90-Day Action Plan</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <h4 className="font-semibold text-blue-900 mb-3" data-testid="heading-days-0-30">Days 1-30: Foundation</h4>
              <ul className="space-y-2 text-sm text-gray-700" data-testid="list-days-0-30">
                {careerPlan.timeline.days_0_30.map((action, index) => (
                  <li key={index} className="flex items-start" data-testid={`action-0-30-${index}`}>
                    <i className="fas fa-circle text-blue-500 text-xs mr-2 mt-1"></i>
                    {action}
                  </li>
                ))}
                {careerPlan.timeline.days_0_30.length === 0 && (
                  <li className="text-gray-500">No actions defined</li>
                )}
              </ul>
            </CardContent>
          </Card>

          <Card className="bg-purple-50 border-purple-200">
            <CardContent className="p-4">
              <h4 className="font-semibold text-purple-900 mb-3" data-testid="heading-days-31-60">Days 31-60: Building</h4>
              <ul className="space-y-2 text-sm text-gray-700" data-testid="list-days-31-60">
                {careerPlan.timeline.days_31_60.map((action, index) => (
                  <li key={index} className="flex items-start" data-testid={`action-31-60-${index}`}>
                    <i className="fas fa-circle text-purple-500 text-xs mr-2 mt-1"></i>
                    {action}
                  </li>
                ))}
                {careerPlan.timeline.days_31_60.length === 0 && (
                  <li className="text-gray-500">No actions defined</li>
                )}
              </ul>
            </CardContent>
          </Card>

          <Card className="bg-green-50 border-green-200">
            <CardContent className="p-4">
              <h4 className="font-semibold text-green-900 mb-3" data-testid="heading-days-61-90">Days 61-90: Execution</h4>
              <ul className="space-y-2 text-sm text-gray-700" data-testid="list-days-61-90">
                {careerPlan.timeline.days_61_90.map((action, index) => (
                  <li key={index} className="flex items-start" data-testid={`action-61-90-${index}`}>
                    <i className="fas fa-circle text-green-500 text-xs mr-2 mt-1"></i>
                    {action}
                  </li>
                ))}
                {careerPlan.timeline.days_61_90.length === 0 && (
                  <li className="text-gray-500">No actions defined</li>
                )}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Skill Roadmap */}
      {careerPlan.skill_roadmap.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-skill-roadmap">Skill Development Roadmap</h3>
          <div className="space-y-4">
            {careerPlan.skill_roadmap.map((skill, index) => (
              <Card key={index} data-testid={`skill-roadmap-${index}`}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-medium text-gray-900" data-testid={`skill-name-${index}`}>{skill.skill}</h4>
                    <span className="text-sm text-gray-500" data-testid={`skill-target-${index}`}>
                      Target: {Math.round(skill.target * 100)}%
                    </span>
                  </div>
                  <div className="mb-3">
                    <div className="flex justify-between text-sm text-gray-600 mb-1">
                      <span>Current Level</span>
                      <span data-testid={`skill-current-${index}`}>{Math.round(skill.current * 100)}%</span>
                    </div>
                    <Progress value={skill.current * 100} className="h-2" data-testid={`skill-progress-${index}`} />
                  </div>
                  <div className="text-sm text-gray-700" data-testid={`skill-actions-${index}`}>
                    <strong>Actions:</strong> {skill.actions.join(", ")}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* KPI Targets */}
      {careerPlan.kpi_targets.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-kpi-targets">Success Metrics (KPIs)</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {careerPlan.kpi_targets.map((kpi, index) => (
              <Card key={index} className="text-center" data-testid={`kpi-card-${index}`}>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-blue-600 mb-1" data-testid={`kpi-target-${index}`}>
                    {kpi.target}
                  </div>
                  <div className="text-sm text-gray-600" data-testid={`kpi-metric-${index}`}>
                    {kpi.metric}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Projects & Portfolio */}
      {careerPlan.projects.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-projects">Recommended Projects</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {careerPlan.projects.map((project, index) => (
              <Card key={index} data-testid={`project-card-${index}`}>
                <CardContent className="p-4">
                  <h4 className="font-semibold text-gray-900 mb-2" data-testid={`project-title-${index}`}>
                    {project.title}
                  </h4>
                  <p className="text-sm text-gray-600 mb-3" data-testid={`project-why-${index}`}>
                    {project.why}
                  </p>
                  <div className="text-xs text-blue-600 font-medium" data-testid={`project-deliverable-${index}`}>
                    Deliverable: {project.deliverable}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Weekly Routine */}
      {careerPlan.weekly_routine.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-weekly-routine">Weekly Routine</h3>
          <Card className="bg-gray-50">
            <CardContent className="p-4">
              <ul className="space-y-2 text-sm text-gray-700" data-testid="list-weekly-routine">
                {careerPlan.weekly_routine.map((task, index) => (
                  <li key={index} className="flex items-start" data-testid={`routine-task-${index}`}>
                    <i className="fas fa-calendar-check text-gray-500 mr-2 mt-0.5"></i>
                    {task}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Networking Plan */}
      {careerPlan.networking.targets.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-networking">Networking Strategy</h3>
          <Card>
            <CardContent className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Target Connections</h4>
                  <div className="flex flex-wrap gap-2" data-testid="container-networking-targets">
                    {careerPlan.networking.targets.map((target, index) => (
                      <Badge key={index} variant="secondary" data-testid={`networking-target-${index}`}>
                        {target}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Cadence</h4>
                  <p className="text-sm text-gray-600" data-testid="text-networking-cadence">
                    {careerPlan.networking.cadence}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
