import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, TrendingUp, TrendingDown, Minus, Shield, Clock, DollarSign, Target } from "lucide-react";

interface MarketInsight {
  id: string;
  role: string;
  marketSafety: 'safe' | 'moderate' | 'risky';
  entryTiming: 'excellent' | 'good' | 'fair' | 'poor';
  insights: string[];
  demandScore: number;
  salaryTrend: 'rising' | 'stable' | 'declining';
  skillsInDemand: string[];
  lastUpdated: string;
}

interface MarketInsightsProps {
  targetRole?: string;
  showFullAnalysis?: boolean;
}

export default function MarketInsights({ targetRole, showFullAnalysis = true }: MarketInsightsProps) {
  const { data: marketData, isLoading } = useQuery<MarketInsight>({
    queryKey: ['/api/market-insights', targetRole],
    enabled: !!targetRole
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!marketData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5" />
            Market Insights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Target className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              No Market Data Available
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              Select a target role to see market insights and entry timing analysis.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const insight: MarketInsight = marketData;

  const getSafetyIcon = (safety: string) => {
    switch (safety) {
      case 'safe': return <Shield className="w-5 h-5 text-green-500" />;
      case 'moderate': return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'risky': return <AlertTriangle className="w-5 h-5 text-red-500" />;
      default: return <Shield className="w-5 h-5 text-gray-500" />;
    }
  };

  const getSafetyColor = (safety: string) => {
    switch (safety) {
      case 'safe': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'moderate': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'risky': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getTimingColor = (timing: string) => {
    switch (timing) {
      case 'excellent': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'good': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'fair': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'poor': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getSalaryTrendIcon = (trend: string) => {
    switch (trend) {
      case 'rising': return <TrendingUp className="w-4 h-4 text-green-500" />;
      case 'declining': return <TrendingDown className="w-4 h-4 text-red-500" />;
      case 'stable': return <Minus className="w-4 h-4 text-gray-500" />;
      default: return <Minus className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <Card data-testid="market-insights">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="w-5 h-5" />
          Market Insights: {insight.role}
        </CardTitle>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Last updated: {new Date(insight.lastUpdated).toLocaleDateString()}
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Safety Assessment */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                {getSafetyIcon(insight.marketSafety)}
                <h4 className="font-semibold">Market Safety</h4>
              </div>
              <Badge className={getSafetyColor(insight.marketSafety)}>
                {insight.marketSafety.toUpperCase()}
              </Badge>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                {insight.marketSafety === 'safe' && "Low risk, stable demand"}
                {insight.marketSafety === 'moderate' && "Moderate risk, some volatility"}
                {insight.marketSafety === 'risky' && "High risk, uncertain demand"}
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-5 h-5 text-green-500" />
                <h4 className="font-semibold">Entry Timing</h4>
              </div>
              <Badge className={getTimingColor(insight.entryTiming)}>
                {insight.entryTiming.toUpperCase()}
              </Badge>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                {insight.entryTiming === 'excellent' && "Perfect time to enter"}
                {insight.entryTiming === 'good' && "Good opportunity window"}
                {insight.entryTiming === 'fair' && "Decent timing, some challenges"}
                {insight.entryTiming === 'poor' && "Consider waiting or upskilling"}
              </p>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-5 h-5 text-purple-500" />
                <h4 className="font-semibold">Salary Trend</h4>
              </div>
              <div className="flex items-center gap-2">
                {getSalaryTrendIcon(insight.salaryTrend)}
                <Badge variant="outline">
                  {insight.salaryTrend.toUpperCase()}
                </Badge>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                {insight.salaryTrend === 'rising' && "Salaries increasing"}
                {insight.salaryTrend === 'stable' && "Salaries stable"}
                {insight.salaryTrend === 'declining' && "Salaries decreasing"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Demand Score */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-semibold">Market Demand Score</h4>
            <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {insight.demandScore}/100
            </span>
          </div>
          <Progress value={insight.demandScore} className="h-3" />
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            {insight.demandScore >= 80 && "Very high demand, excellent job prospects"}
            {insight.demandScore >= 60 && insight.demandScore < 80 && "Good demand, solid job opportunities"}
            {insight.demandScore >= 40 && insight.demandScore < 60 && "Moderate demand, competitive market"}
            {insight.demandScore < 40 && "Lower demand, consider skill development"}
          </p>
        </div>

        {showFullAnalysis && (
          <>
            {/* Skills in Demand */}
            <div>
              <h4 className="font-semibold mb-3">Skills Currently in High Demand</h4>
              <div className="flex flex-wrap gap-2">
                {insight.skillsInDemand.map((skill) => (
                  <Badge key={skill} variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Market Insights */}
            <div>
              <h4 className="font-semibold mb-3">Key Market Insights</h4>
              <div className="space-y-3">
                {insight.insights.map((item, index) => (
                  <div key={index} className="flex items-start gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                    <p className="text-sm text-gray-700 dark:text-gray-300">{item}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommendation */}
            <div className="border-t pt-4">
              <div className={`p-4 rounded-lg ${
                insight.entryTiming === 'excellent' || insight.entryTiming === 'good' 
                  ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                  : insight.entryTiming === 'fair'
                  ? 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800'
                  : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
              }`}>
                <h4 className="font-semibold mb-2">Recommendation</h4>
                <p className="text-sm">
                  {insight.entryTiming === 'excellent' && insight.marketSafety === 'safe' && 
                    "🎯 This is an excellent time to enter this field! Market conditions are favorable with strong demand and job security."}
                  {insight.entryTiming === 'good' && insight.marketSafety !== 'risky' && 
                    "✅ Good opportunity to enter this field. Focus on building the in-demand skills to maximize your chances."}
                  {insight.entryTiming === 'fair' || insight.marketSafety === 'moderate' && 
                    "⚠️ Consider strengthening your skill set before entering. Market is competitive but opportunities exist."}
                  {insight.entryTiming === 'poor' || insight.marketSafety === 'risky' && 
                    "🚨 Consider waiting or exploring adjacent roles. Focus on skill development and market monitoring."}
                </p>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}