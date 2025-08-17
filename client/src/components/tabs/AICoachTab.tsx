import { useState } from "react";
import { ThumbsUp, ThumbsDown, RefreshCw, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type CoachData = {
  bullet_improvements: string[];
  action_plan: string[];
  keyword_pack: string[];
};

export default function AICoachTab({ data }: { data: CoachData }) {
  const [feedback, setFeedback] = useState<{ [k: number]: string }>({});

  const copyKeywords = async () => {
    if (data.keyword_pack?.length > 0) {
      await navigator.clipboard.writeText(data.keyword_pack.join(", "));
    }
  };

  const generateNewAdvice = () => {
    // This would trigger a new AI call in a real implementation
    console.log("Generate new advice requested");
  };

  return (
    <div className="space-y-6" data-testid="ai-coach-tab">
      <div className="text-center space-y-2">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Personalized Career Coaching
        </h3>
        <p className="text-gray-600 dark:text-gray-400 text-sm max-w-2xl mx-auto">
          Based on your resume and chosen career path, here are tailored suggestions to strengthen your profile.
        </p>
      </div>

      {/* Bullet Improvements Section */}
      <section className="space-y-4">
        <h4 className="font-semibold text-gray-900 dark:text-gray-100" data-testid="heading-bullet-improvements">
          Top 5 Bullet Improvements
        </h4>
        <div className="grid md:grid-cols-2 gap-4">
          {(data.bullet_improvements || []).map((improvement, i) => (
            <Card key={i} className="border-l-4 border-l-blue-500" data-testid={`improvement-card-${i}`}>
              <CardContent className="p-4 space-y-2">
                <span className="text-xs uppercase tracking-wide text-blue-600 dark:text-blue-400 font-medium">
                  Writing Tips
                </span>
                <p className="text-gray-700 dark:text-gray-300 text-sm">{improvement}</p>
                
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
            disabled={!data.keyword_pack?.length}
            data-testid="button-copy-keywords"
          >
            <Copy className="w-4 h-4 mr-1" />
            Copy Keywords
          </Button>
        </div>
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-wrap gap-2" data-testid="keyword-pack-list">
              {(data.keyword_pack || []).map((keyword, i) => (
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