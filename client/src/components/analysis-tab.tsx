import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import ProgressRing from "@/components/ui/progress-ring";
import SkillHeatmap from "@/components/ui/skill-heatmap";
import type { UseResumeAnalyzerReturn } from "@/hooks/use-resume-analyzer";

interface AnalysisTabProps {
  analyzer: UseResumeAnalyzerReturn;
}

export default function AnalysisTab({ analyzer }: AnalysisTabProps) {
  const { analysis, isAnalyzing, mode } = analyzer;

  if (isAnalyzing) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="text-center py-12">
        <i className="fas fa-chart-line text-6xl text-gray-300 mb-4"></i>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Analysis Not Ready</h3>
        <p className="text-gray-600 mb-6">Upload a resume and click "Analyze Resume" to see detailed analysis</p>
      </div>
    );
  }

  const score = analysis.ats_score || analysis.quality_score || 0;
  const scoreType = mode === "ats" ? "ATS Score" : "Quality Score";

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Score Display */}
        <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900" data-testid="heading-score">{scoreType}</h3>
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                {mode === "ats" ? "With JD" : "Quality Mode"}
              </Badge>
            </div>
            <div className="flex items-center justify-center mb-4">
              <ProgressRing value={score} size="large" data-testid="progress-ring-score" />
            </div>
            <p className="text-center text-gray-600 text-sm">
              {score >= 80 ? "Excellent!" : score >= 60 ? "Good match! Some optimization needed." : "Needs improvement"}
            </p>
          </CardContent>
        </Card>

        {/* Red Flags */}
        <Card className="bg-gradient-to-br from-red-50 to-pink-50 border-red-200">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-red-flags">
              <i className="fas fa-exclamation-triangle text-red-500 mr-2"></i>Red Flags
            </h3>
            <div className="space-y-2" data-testid="container-red-flags">
              {analysis.red_flags.map((flag, index) => (
                <div key={index} className="flex items-center text-sm text-red-700" data-testid={`red-flag-${index}`}>
                  <i className="fas fa-times-circle mr-2"></i>
                  {flag}
                </div>
              ))}
              {analysis.red_flags.length === 0 && (
                <div className="text-sm text-green-700">
                  <i className="fas fa-check-circle mr-2"></i>
                  No major issues found!
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Strengths */}
        <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-strengths">
              <i className="fas fa-check-circle text-green-500 mr-2"></i>Strengths
            </h3>
            <div className="flex flex-wrap gap-2" data-testid="container-strengths">
              {analysis.strengths.map((strength, index) => (
                <Badge key={index} variant="secondary" className="bg-green-100 text-green-800" data-testid={`strength-${index}`}>
                  {strength}
                </Badge>
              ))}
              {analysis.strengths.length === 0 && (
                <span className="text-gray-500 text-sm">No specific strengths identified</span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Missing Keywords or Weak Verbs */}
        <Card className="bg-gradient-to-br from-orange-50 to-amber-50 border-orange-200">
          <CardContent className="p-6">
            {mode === "ats" ? (
              <>
                <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-missing-keywords">
                  <i className="fas fa-search text-orange-500 mr-2"></i>Missing Keywords
                </h3>
                <div className="flex flex-wrap gap-2" data-testid="container-missing-keywords">
                  {analysis.missing_keywords.map((keyword, index) => (
                    <Badge key={index} variant="secondary" className="bg-orange-100 text-orange-800" data-testid={`missing-keyword-${index}`}>
                      {keyword}
                    </Badge>
                  ))}
                  {analysis.missing_keywords.length === 0 && (
                    <span className="text-gray-500 text-sm">All key terms covered!</span>
                  )}
                </div>
              </>
            ) : (
              <>
                <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-weak-verbs">
                  <i className="fas fa-edit text-orange-500 mr-2"></i>Weak Action Verbs
                </h3>
                <div className="flex flex-wrap gap-2" data-testid="container-weak-verbs">
                  {analysis.weak_verbs.map((verb, index) => (
                    <Badge key={index} variant="secondary" className="bg-orange-100 text-orange-800" data-testid={`weak-verb-${index}`}>
                      {verb}
                    </Badge>
                  ))}
                  {analysis.weak_verbs.length === 0 && (
                    <span className="text-gray-500 text-sm">Strong action verbs used!</span>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Skill Heatmap - Only show for ATS mode */}
      {mode === "ats" && analysis.skill_match.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-6" data-testid="heading-skill-heatmap">Skill Match Heatmap</h3>
            <SkillHeatmap skills={analysis.skill_match} data-testid="skill-heatmap" />
          </CardContent>
        </Card>
      )}

      {/* Metric Opportunities */}
      {analysis.metric_opportunities.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-metric-opportunities">
              <i className="fas fa-chart-bar text-blue-500 mr-2"></i>Metric Opportunities
            </h3>
            <div className="space-y-2" data-testid="container-metric-opportunities">
              {analysis.metric_opportunities.map((opportunity, index) => (
                <div key={index} className="flex items-center text-sm text-blue-700 bg-blue-50 p-2 rounded" data-testid={`metric-opportunity-${index}`}>
                  <i className="fas fa-plus-circle mr-2"></i>
                  {opportunity}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Inferred Roles - Only show for quality mode */}
      {mode === "quality" && analysis.inferred_roles && analysis.inferred_roles.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-inferred-roles">
              <i className="fas fa-user-tag text-purple-500 mr-2"></i>Likely Target Roles
            </h3>
            <div className="flex flex-wrap gap-2" data-testid="container-inferred-roles">
              {analysis.inferred_roles.map((role, index) => (
                <Badge key={index} variant="secondary" className="bg-purple-100 text-purple-800" data-testid={`inferred-role-${index}`}>
                  {role}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
