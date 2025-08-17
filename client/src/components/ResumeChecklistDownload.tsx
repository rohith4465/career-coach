import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Download, CheckCircle, FileText, Star } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  priority: 'high' | 'medium' | 'low';
}

interface ResumeChecklist {
  id: string;
  courseName: string;
  checklistItems: ChecklistItem[];
  completedAt?: string;
  downloadedAt?: string;
}

interface ResumeChecklistDownloadProps {
  courseId: string;
  courseName: string;
  onComplete?: () => void;
}

export default function ResumeChecklistDownload({ courseId, courseName, onComplete }: ResumeChecklistDownloadProps) {
  const { toast } = useToast();
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());

  const { data: checklist, isLoading } = useQuery<ResumeChecklist>({
    queryKey: ['/api/resume-checklist', courseId],
  });

  const generateChecklist = useMutation({
    mutationFn: async () => {
      return apiRequest('/api/resume-checklist/generate', 'POST', {
        courseId,
        courseName
      });
    },
    onSuccess: (data: any) => {
      toast({
        title: "Checklist Generated!",
        description: `Resume improvement checklist ready for ${courseName}`,
      });
    }
  });

  const downloadChecklist = useMutation({
    mutationFn: async () => {
      return apiRequest('/api/resume-checklist/download', 'POST', {
        courseId,
        completedItems: Array.from(checkedItems)
      });
    },
    onSuccess: (data: any) => {
      // Trigger file download
      const blob = new Blob([data.content], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${courseName}-Resume-Checklist.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Checklist Downloaded!",
        description: "Your personalized resume improvement checklist has been saved.",
      });
      
      onComplete?.();
    }
  });

  const toggleItem = (itemId: string) => {
    const newCheckedItems = new Set(checkedItems);
    if (newCheckedItems.has(itemId)) {
      newCheckedItems.delete(itemId);
    } else {
      newCheckedItems.add(itemId);
    }
    setCheckedItems(newCheckedItems);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!checklist) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Resume Improvement Checklist
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <FileText className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Generate Your Checklist
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Complete {courseName} to unlock a personalized resume improvement checklist
            </p>
            <Button 
              onClick={() => generateChecklist.mutate()}
              disabled={generateChecklist.isPending}
              data-testid="button-generate-checklist"
            >
              <Star className="w-4 h-4 mr-2" />
              Generate Checklist
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const completionPercentage = Math.round((checkedItems.size / checklist.checklistItems.length) * 100);
  const highPriorityItems = checklist.checklistItems.filter((item: ChecklistItem) => item.priority === 'high');
  const highPriorityCompleted = highPriorityItems.filter((item: ChecklistItem) => checkedItems.has(item.id)).length;

  return (
    <Card data-testid="resume-checklist-download">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Resume Improvement Checklist - {courseName}
        </CardTitle>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Overall Progress</span>
            <span>{checkedItems.size}/{checklist.checklistItems.length} completed</span>
          </div>
          <Progress value={completionPercentage} className="h-2" />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* High Priority Items */}
        <div>
          <h4 className="font-semibold mb-3 flex items-center gap-2">
            <Star className="w-4 h-4 text-yellow-500" />
            High Priority Items ({highPriorityCompleted}/{highPriorityItems.length})
          </h4>
          <div className="space-y-3">
            {highPriorityItems.map((item: ChecklistItem) => (
              <div key={item.id} className="flex items-start gap-3 p-3 border rounded-lg bg-red-50 dark:bg-red-900/20">
                <Checkbox
                  checked={checkedItems.has(item.id)}
                  onCheckedChange={() => toggleItem(item.id)}
                  data-testid={`checkbox-high-priority-${item.id}`}
                />
                <div className="flex-1">
                  <h5 className="font-medium">{item.title}</h5>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{item.description}</p>
                  <Badge variant="destructive" className="mt-2">High Priority</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Other Items */}
        <div>
          <h4 className="font-semibold mb-3">Additional Improvements</h4>
          <div className="space-y-3">
            {checklist.checklistItems
              .filter((item: ChecklistItem) => item.priority !== 'high')
              .map((item: ChecklistItem) => (
                <div key={item.id} className="flex items-start gap-3 p-3 border rounded-lg">
                  <Checkbox
                    checked={checkedItems.has(item.id)}
                    onCheckedChange={() => toggleItem(item.id)}
                    data-testid={`checkbox-item-${item.id}`}
                  />
                  <div className="flex-1">
                    <h5 className="font-medium">{item.title}</h5>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{item.description}</p>
                    <Badge variant={item.priority === 'medium' ? 'default' : 'outline'} className="mt-2">
                      {item.priority} Priority
                    </Badge>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Download Section */}
        <div className="border-t pt-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Complete items and download your personalized checklist
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Recommended: Complete all high-priority items before downloading
              </p>
            </div>
            <Button
              onClick={() => downloadChecklist.mutate()}
              disabled={downloadChecklist.isPending || checkedItems.size === 0}
              data-testid="button-download-checklist"
            >
              <Download className="w-4 h-4 mr-2" />
              {downloadChecklist.isPending ? 'Generating...' : 'Download PDF'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}