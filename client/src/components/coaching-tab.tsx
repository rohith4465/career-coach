import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { UseResumeAnalyzerReturn } from "@/hooks/use-resume-analyzer";

interface CoachingTabProps {
  analyzer: UseResumeAnalyzerReturn;
}

export default function CoachingTab({ analyzer }: CoachingTabProps) {
  const { coaching, isCoaching } = analyzer;
  const { toast } = useToast();
  const [copiedItems, setCopiedItems] = useState<Set<string>>(new Set());

  if (isCoaching) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!coaching) {
    return (
      <div className="text-center py-12">
        <i className="fas fa-user-tie text-6xl text-gray-300 mb-4"></i>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">AI Coaching Not Ready</h3>
        <p className="text-gray-600 mb-6">Complete the analysis first, then click "AI Suggestions" to get personalized coaching</p>
      </div>
    );
  }

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedItems(prev => new Set(prev).add(id));
      toast({
        title: "Copied!",
        description: "Text copied to clipboard",
      });
      setTimeout(() => {
        setCopiedItems(prev => {
          const newSet = new Set(prev);
          newSet.delete(id);
          return newSet;
        });
      }, 2000);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* AI Summary */}
      <Card className="bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-200">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-3" data-testid="heading-career-summary">
            <i className="fas fa-user-tie text-purple-500 mr-2"></i>Career Fit Summary
          </h3>
          <p className="text-gray-700" data-testid="text-career-summary">{coaching.summary}</p>
        </CardContent>
      </Card>

      {/* Bullet Point Rewrites */}
      {coaching.bullet_rewrites.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-bullet-improvements">Bullet Point Improvements</h3>
          <div className="space-y-4">
            {coaching.bullet_rewrites.map((rewrite, index) => (
              <Card key={index} data-testid={`bullet-rewrite-${index}`}>
                <CardContent className="p-4">
                  <div className="mb-3">
                    <div className="text-sm font-medium text-red-600 mb-1">Before:</div>
                    <p className="text-sm text-gray-700 bg-red-50 p-3 rounded" data-testid={`bullet-before-${index}`}>
                      {rewrite.old}
                    </p>
                  </div>
                  <div className="mb-3">
                    <div className="text-sm font-medium text-green-600 mb-1">After:</div>
                    <p className="text-sm text-gray-700 bg-green-50 p-3 rounded" data-testid={`bullet-after-${index}`}>
                      {rewrite.new}
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(rewrite.new, `rewrite-${index}`)}
                      className="text-blue-700 border-blue-200 hover:bg-blue-50"
                      data-testid={`button-copy-rewrite-${index}`}
                    >
                      <i className="fas fa-copy mr-1"></i>
                      {copiedItems.has(`rewrite-${index}`) ? "Copied!" : "Copy"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-green-700 border-green-200 hover:bg-green-50"
                      data-testid={`button-apply-rewrite-${index}`}
                    >
                      <i className="fas fa-check mr-1"></i>
                      Apply
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Headlines */}
      {coaching.headline_suggestions.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-headlines">Resume Headlines</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {coaching.headline_suggestions.map((headline, index) => (
              <Card key={index} className="hover:border-blue-300 cursor-pointer transition-colors" data-testid={`headline-card-${index}`}>
                <CardContent className="p-4">
                  <p className="font-medium text-gray-900 mb-2" data-testid={`headline-text-${index}`}>{headline}</p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyToClipboard(headline, `headline-${index}`)}
                    className="text-blue-700 border-blue-200 hover:bg-blue-50"
                    data-testid={`button-copy-headline-${index}`}
                  >
                    <i className="fas fa-copy mr-1"></i>
                    {copiedItems.has(`headline-${index}`) ? "Copied!" : "Copy"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Role-Specific Tips */}
      {coaching.role_specific_tips.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4" data-testid="heading-role-tips">Role-Specific Tips</h3>
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <ul className="space-y-2 text-sm text-gray-700" data-testid="list-role-tips">
                {coaching.role_specific_tips.map((tip, index) => (
                  <li key={index} className="flex items-start" data-testid={`role-tip-${index}`}>
                    <i className="fas fa-lightbulb text-blue-500 mr-2 mt-0.5"></i>
                    {tip}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
