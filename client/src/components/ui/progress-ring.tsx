import { cn } from "@/lib/utils";

interface ProgressRingProps {
  value: number; // 0-100
  size?: "small" | "medium" | "large";
  className?: string;
  "data-testid"?: string;
}

export default function ProgressRing({
  value,
  size = "medium",
  className,
  "data-testid": testId,
}: ProgressRingProps) {
  const sizeMap = {
    small: { outer: 64, inner: 56, stroke: 4, text: "text-lg" },
    medium: { outer: 96, inner: 80, stroke: 6, text: "text-2xl" },
    large: { outer: 128, inner: 112, stroke: 8, text: "text-3xl" },
  };

  const config = sizeMap[size];
  const radius = config.inner;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (value / 100) * circumference;

  // Color based on score
  const getColor = (score: number) => {
    if (score >= 80) return "#10B981"; // green
    if (score >= 60) return "#3B82F6"; // blue
    if (score >= 40) return "#F59E0B"; // amber
    return "#EF4444"; // red
  };

  const color = getColor(value);

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)} data-testid={testId}>
      <svg
        className="transform -rotate-90"
        width={config.outer}
        height={config.outer}
      >
        {/* Background circle */}
        <circle
          cx={config.outer / 2}
          cy={config.outer / 2}
          r={radius}
          stroke="#E5E7EB"
          strokeWidth={config.stroke}
          fill="transparent"
        />
        
        {/* Progress circle */}
        <circle
          cx={config.outer / 2}
          cy={config.outer / 2}
          r={radius}
          stroke={color}
          strokeWidth={config.stroke}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      
      {/* Score text */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={cn("font-bold text-gray-900", config.text)}>
          {Math.round(value)}
        </span>
      </div>
    </div>
  );
}
