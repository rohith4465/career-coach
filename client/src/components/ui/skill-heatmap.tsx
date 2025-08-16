import { Progress } from "@/components/ui/progress";

interface SkillMatch {
  skill: string;
  resume: number; // 0-1
  jd: number; // 0-1
}

interface SkillHeatmapProps {
  skills: SkillMatch[];
  "data-testid"?: string;
}

export default function SkillHeatmap({ skills, "data-testid": testId }: SkillHeatmapProps) {
  if (skills.length === 0) {
    return (
      <div className="text-center text-gray-500 py-8" data-testid={testId}>
        No skill matches to display
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid={testId}>
      {skills.map((skill, index) => (
        <div key={index} className="flex items-center justify-between" data-testid={`skill-match-${index}`}>
          <span className="text-sm font-medium text-gray-700 w-24 flex-shrink-0" data-testid={`skill-name-${index}`}>
            {skill.skill}
          </span>
          
          <div className="flex-1 mx-4">
            <div className="flex space-x-2">
              <div className="flex-1">
                <div className="text-xs text-gray-500 mb-1">Your Level</div>
                <Progress 
                  value={skill.resume * 100} 
                  className="h-2" 
                  data-testid={`skill-resume-progress-${index}`}
                />
              </div>
              <div className="flex-1">
                <div className="text-xs text-gray-500 mb-1">Required</div>
                <Progress 
                  value={skill.jd * 100} 
                  className="h-2 [&>div]:bg-green-500" 
                  data-testid={`skill-jd-progress-${index}`}
                />
              </div>
            </div>
          </div>
          
          <span className="text-sm text-gray-600 flex-shrink-0" data-testid={`skill-percentage-${index}`}>
            {Math.round(skill.resume * 100)}% / {Math.round(skill.jd * 100)}%
          </span>
        </div>
      ))}
    </div>
  );
}
