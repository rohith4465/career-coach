import { useState } from "react";
import { Clock, BookOpen, Target, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type CareerPlanData = {
  short_term: string[];
  medium_term: string[];
  long_term: string[];
  tracks?: Record<string, {
    short_term: string[];
    medium_term: string[];
    long_term: string[];
  }>;
};

export default function CareerPlanTab({ data }: { data: CareerPlanData }) {
  const [status, setStatus] = useState<{ [k: string]: string }>({});

  const updateStatus = (key: string, value: string) => {
    setStatus({ ...status, [key]: value });
  };

  const getStatusColor = (statusValue: string) => {
    switch (statusValue) {
      case "done": return "text-green-600 dark:text-green-400";
      case "in_progress": return "text-blue-600 dark:text-blue-400";
      default: return "text-gray-500 dark:text-gray-400";
    }
  };

  const getStatusIcon = (statusValue: string) => {
    switch (statusValue) {
      case "done": return <CheckCircle2 className="w-4 h-4" />;
      case "in_progress": return <Clock className="w-4 h-4" />;
      default: return <BookOpen className="w-4 h-4" />;
    }
  };

  const TimelineSection = ({ 
    title, 
    items, 
    icon, 
    bgColor, 
    keyPrefix 
  }: { 
    title: string; 
    items: string[]; 
    icon: React.ReactNode; 
    bgColor: string;
    keyPrefix: string;
  }) => (
    <div className={`p-5 rounded-2xl ${bgColor} space-y-3`}>
      <div className="flex items-center gap-2">
        {icon}
        <h4 className="font-medium text-gray-800 dark:text-gray-200">{title}</h4>
      </div>
      <div className="space-y-3">
        {items.map((item, i) => {
          const itemKey = `${keyPrefix}-${i}`;
          const currentStatus = status[itemKey] || "not_started";
          return (
            <div key={i} className="flex justify-between items-start gap-3" data-testid={`milestone-${keyPrefix}-${i}`}>
              <div className="flex-1">
                <p className="text-sm text-gray-700 dark:text-gray-300">{item}</p>
              </div>
              <div className="flex items-center gap-2">
                <div className={getStatusColor(currentStatus)}>
                  {getStatusIcon(currentStatus)}
                </div>
                <Select value={currentStatus} onValueChange={(value) => updateStatus(itemKey, value)}>
                  <SelectTrigger className="w-32 h-8 text-xs" data-testid={`status-select-${keyPrefix}-${i}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="not_started">Not Started</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="done">Done ✅</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6" data-testid="career-plan-tab">
      <div className="text-center space-y-2">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Your Personalized Career Plan
        </h3>
        <p className="text-gray-600 dark:text-gray-400 text-sm max-w-2xl mx-auto">
          A step-by-step learning path tailored to your goals. Track progress and complete milestones.
        </p>
      </div>

      {/* Main Timeline */}
      <div className="grid md:grid-cols-3 gap-4">
        <TimelineSection
          title="Short Term (0-3 months)"
          items={data.short_term || []}
          icon={<Target className="w-4 h-4 text-green-600 dark:text-green-400" />}
          bgColor="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800"
          keyPrefix="short"
        />
        <TimelineSection
          title="Medium Term (3-12 months)"
          items={data.medium_term || []}
          icon={<Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
          bgColor="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800"
          keyPrefix="medium"
        />
        <TimelineSection
          title="Long Term (12+ months)"
          items={data.long_term || []}
          icon={<BookOpen className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
          bgColor="bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800"
          keyPrefix="long"
        />
      </div>

      {/* Career Tracks (if available) */}
      {data.tracks && Object.keys(data.tracks).length > 0 && (
        <Card>
          <CardContent className="p-6">
            <h4 className="font-semibold mb-4 text-gray-900 dark:text-gray-100" data-testid="heading-career-tracks">
              Specialized Career Tracks
            </h4>
            <Tabs defaultValue={Object.keys(data.tracks)[0]} className="w-full">
              <TabsList className="grid w-full grid-cols-2" data-testid="tracks-tabs">
                {Object.keys(data.tracks).map((trackName) => (
                  <TabsTrigger key={trackName} value={trackName} data-testid={`track-tab-${trackName.toLowerCase().replace(/\s+/g, '-')}`}>
                    {trackName}
                  </TabsTrigger>
                ))}
              </TabsList>
              {Object.entries(data.tracks).map(([trackName, trackPlan]) => (
                <TabsContent key={trackName} value={trackName} className="mt-4" data-testid={`track-content-${trackName.toLowerCase().replace(/\s+/g, '-')}`}>
                  <div className="grid md:grid-cols-3 gap-4">
                    <TimelineSection
                      title="Short Term"
                      items={trackPlan.short_term || []}
                      icon={<Target className="w-4 h-4 text-green-600 dark:text-green-400" />}
                      bgColor="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800"
                      keyPrefix={`${trackName}-short`}
                    />
                    <TimelineSection
                      title="Medium Term"
                      items={trackPlan.medium_term || []}
                      icon={<Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                      bgColor="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800"
                      keyPrefix={`${trackName}-medium`}
                    />
                    <TimelineSection
                      title="Long Term"
                      items={trackPlan.long_term || []}
                      icon={<BookOpen className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
                      bgColor="bg-purple-50 dark:bg-purple-950 border border-purple-200 dark:border-purple-800"
                      keyPrefix={`${trackName}-long`}
                    />
                  </div>
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
}