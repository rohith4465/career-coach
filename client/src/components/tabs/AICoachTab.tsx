import { useState } from "react";
import { ThumbsUp, ThumbsDown, RefreshCw, Copy, Target, CheckCircle, Clock, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import MotivationalQuotes from "../MotivationalQuotes";
import MarketInsights from "../MarketInsights";

type CoachData = {
  bullet_improvements: string[];
  action_plan: string[];
  keyword_pack: string[];
  actionSteps?: ActionStep[];
  targetRole?: string;
  coaching?: any; // Full coaching object from API
};

type ActionStep = {
  step: number;
  title: string;
  description: string;
  timeframe: string;
  priority: 'high' | 'medium' | 'low';
  completed?: boolean;
};

export default function AICoachTab({ data }: { data: CoachData }) {
  const [feedback, setFeedback] = useState<{ [k: number]: string }>({});
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  // Extract dynamic action steps from the coaching data
  const parseActionSteps = (coaching: any): ActionStep[] => {
    if (!coaching) return [];
    
    const steps: ActionStep[] = [];
    let stepCounter = 1;

    // Parse format suggestions as immediate improvements
    if (coaching.format_suggestions?.length > 0) {
      coaching.format_suggestions.forEach((improvement: string, index: number) => {
        steps.push({
          step: stepCounter++,
          title: `Format Enhancement ${index + 1}`,
          description: improvement,
          timeframe: "1-3 days",
          priority: "high"
        });
      });
    }

    // Parse experience recommendations as role-specific tips
    if (coaching.experience_recommendations?.length > 0) {
      coaching.experience_recommendations.forEach((tip: string, index: number) => {
        steps.push({
          step: stepCounter++,
          title: `Role-Specific Enhancement ${index + 1}`,
          description: tip,
          timeframe: "1 week",
          priority: "medium"
        });
      });
    }

    // Parse bullet improvements
    if (coaching.bullet_improvements?.length > 0) {
      coaching.bullet_improvements.forEach((improvement: any, index: number) => {
        const desc = typeof improvement === 'string' ? improvement : 
                    improvement.new ? `${improvement.old} → ${improvement.new}` : 
                    improvement.description || improvement;
        steps.push({
          step: stepCounter++,
          title: `Bullet Enhancement ${index + 1}`,
          description: desc,
          timeframe: "30 minutes",
          priority: "high"
        });
      });
    }

    // Parse priority actions as next steps
    if (coaching.priority_actions?.length > 0) {
      coaching.priority_actions.forEach((action: string, index: number) => {
        steps.push({
          step: stepCounter++,
          title: `Priority Action ${index + 1}`,
          description: action,
          timeframe: "1 week",
          priority: "medium"
        });
      });
    }

    return steps;
  };

  const actionSteps = parseActionSteps((data as any).coaching || data);

  const copyKeywords = async () => {
    const keywords = (data as any).coaching?.keyword_pack || data.keyword_pack || [];
    if (keywords.length > 0) {
      await navigator.clipboard.writeText(keywords.join(", "));
    }
  };

  const generateNewAdvice = () => {
    // This would trigger a new AI call in a real implementation
    console.log("Generate new advice requested");
  };

  const toggleStepCompletion = (stepNumber: number) => {
    const newCompletedSteps = new Set(completedSteps);
    if (newCompletedSteps.has(stepNumber)) {
      newCompletedSteps.delete(stepNumber);
    } else {
      newCompletedSteps.add(stepNumber);
    }
    setCompletedSteps(newCompletedSteps);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  return (
    <div className="space-y-6" data-testid="ai-coach-tab">
      {/* Motivational Quote */}
      <MotivationalQuotes category="career" showControls={false} autoRefresh={true} />

      <div className="text-center space-y-2">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Personalized Career Coaching
        </h3>
        <p className="text-gray-600 dark:text-gray-400 text-sm max-w-2xl mx-auto">
          Based on your resume and chosen career path, here are tailored suggestions to strengthen your profile.
        </p>
      </div>

      {/* Market Insights */}
      {data.targetRole && (
        <MarketInsights targetRole={data.targetRole} showFullAnalysis={false} />
      )}

      {/* 7-Step Action Plan */}
      <Card className="border-l-4 border-l-green-500">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5" />
            7-Step Action Plan for Career Success
          </CardTitle>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Follow this comprehensive roadmap to maximize your career prospects
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {actionSteps.map((step) => (
              <div key={step.step} className={`p-4 border rounded-lg transition-all ${
                completedSteps.has(step.step) 
                  ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' 
                  : 'bg-white dark:bg-gray-800'
              }`}>
                <div className="flex items-start gap-3">
                  <Checkbox
                    checked={completedSteps.has(step.step)}
                    onCheckedChange={() => toggleStepCompletion(step.step)}
                    data-testid={`checkbox-step-${step.step}`}
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full flex items-center justify-center text-sm font-medium">
                          {step.step}
                        </span>
                        <h4 className={`font-semibold ${completedSteps.has(step.step) ? 'line-through text-gray-500' : ''}`}>
                          {step.title}
                        </h4>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getPriorityColor(step.priority)}>
                          {step.priority}
                        </Badge>
                        <div className="flex items-center gap-1 text-sm text-gray-500">
                          <Clock className="w-3 h-3" />
                          {step.timeframe}
                        </div>
                      </div>
                    </div>
                    <p className={`text-sm ${completedSteps.has(step.step) ? 'text-gray-500' : 'text-gray-700 dark:text-gray-300'}`}>
                      {step.description}
                    </p>
                    {completedSteps.has(step.step) && (
                      <div className="flex items-center gap-1 mt-2 text-green-600 dark:text-green-400 text-sm">
                        <CheckCircle className="w-4 h-4" />
                        Completed
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-blue-900 dark:text-blue-100">
                  Progress: {completedSteps.size}/{actionSteps.length} Steps Complete
                </h4>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {completedSteps.size === actionSteps.length 
                    ? "🎉 Congratulations! You've completed all action steps!"
                    : `${actionSteps.length - completedSteps.size} steps remaining`}
                </p>
              </div>
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
{actionSteps.length > 0 ? Math.round((completedSteps.size / actionSteps.length) * 100) : 0}%
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bullet Improvements Section */}
      <section className="space-y-4">
        <h4 className="font-semibold text-gray-900 dark:text-gray-100" data-testid="heading-bullet-improvements">
          Top 5 Bullet Improvements
        </h4>
        <div className="grid md:grid-cols-2 gap-4">
          {((data as any).coaching?.bullet_improvements || data.bullet_improvements || []).map((improvement, i) => (
            <Card key={i} className="border-l-4 border-l-blue-500" data-testid={`improvement-card-${i}`}>
              <CardContent className="p-4 space-y-2">
                <span className="text-xs uppercase tracking-wide text-blue-600 dark:text-blue-400 font-medium">
                  Writing Tips
                </span>
                <p className="text-gray-700 dark:text-gray-300 text-sm">
                  {typeof improvement === 'string' ? improvement : improvement.description || improvement.new || 'No improvement text available'}
                </p>
                
                {/* Evidence indicator */}
                <div className="text-xs text-gray-500 dark:text-gray-400 italic">
                  Based on your resume data and missing keywords
                </div>
                
                <div className="flex gap-2 pt-2">
                  <Button
                    onClick={() => setFeedback({...feedback, [i]: "yes"})}
                    variant={feedback[i] === "yes" ? "default" : "outline"}
                    size="sm"
                    data-testid={`button-helpful-${i}`}
                  >
                    <ThumbsUp className="w-3 h-3 mr-1" />
                    Helpful
                  </Button>
                  <Button
                    onClick={() => setFeedback({...feedback, [i]: "no"})}
                    variant={feedback[i] === "no" ? "destructive" : "outline"}
                    size="sm"
                    data-testid={`button-not-relevant-${i}`}
                  >
                    <ThumbsDown className="w-3 h-3 mr-1" />
                    Not Relevant
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 7-Step Action Plan */}
      <section className="space-y-4">
        <h4 className="font-semibold text-gray-900 dark:text-gray-100" data-testid="heading-action-plan">
          7-Step Action Plan
        </h4>
        <Card>
          <CardContent className="p-6">
            <ol className="list-decimal ml-6 space-y-2" data-testid="action-plan-list">
              {(data.action_plan || []).map((action, i) => (
                <li key={i} className="text-gray-700 dark:text-gray-300" data-testid={`action-step-${i}`}>
                  {action}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </section>

      {/* Keyword Pack */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-gray-900 dark:text-gray-100" data-testid="heading-keyword-pack">
            Keyword Pack
          </h4>
          <Button 
            onClick={copyKeywords} 
            variant="outline" 
            size="sm"
            disabled={!((data as any).coaching?.keyword_pack || data.keyword_pack)?.length}
            data-testid="button-copy-keywords"
          >
            <Copy className="w-4 h-4 mr-1" />
            Copy Keywords
          </Button>
        </div>
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-wrap gap-2" data-testid="keyword-pack-list">
              {((data as any).coaching?.keyword_pack || data.keyword_pack || []).map((keyword, i) => (
                <span 
                  key={i} 
                  className="px-2 py-1 rounded-full bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 text-sm"
                  data-testid={`keyword-${i}`}
                >
                  {keyword}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Generate New Advice */}
      <div className="pt-4 text-center">
        <Button 
          onClick={generateNewAdvice} 
          className="bg-blue-600 hover:bg-blue-700 text-white"
          data-testid="button-generate-new-advice"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Generate New Advice
        </Button>
      </div>
    </div>
  );
}