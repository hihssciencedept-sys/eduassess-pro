import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  AlertTriangle, CheckCircle, Target, BookOpen, TrendingDown,
  Brain, Lightbulb, ArrowRight
} from "lucide-react";

interface LearningGap {
  id: string;
  objectiveName: string;
  masteryLevel: number;
  questionsAttempted: number;
  questionsCorrect: number;
  averageScore: number;
  severity: 'critical' | 'moderate' | 'minor' | 'mastered';
  concepts: string[];
  recommendations: string[];
}

interface LearningGapsProps {
  studentId: string;
  subjectId: string;
  className?: string;
}

// Helper functions for generating recommendations
const generateRecommendations = (gap: any, masteryPercentage: number): string[] => {
  const recommendations = [];
  
  if (masteryPercentage < 40) {
    recommendations.push("Start with fundamental concepts and build up gradually");
    recommendations.push("Work through guided examples step-by-step");
    recommendations.push("Practice basic problems before attempting complex ones");
  } else if (masteryPercentage < 60) {
    recommendations.push("Focus on common mistake patterns to avoid errors");
    recommendations.push("Practice with similar problems to reinforce understanding");
    recommendations.push("Review explanations for incorrect answers");
  } else if (masteryPercentage < 80) {
    recommendations.push("Practice with more challenging variations");
    recommendations.push("Focus on speed and accuracy improvement");
    recommendations.push("Apply concepts to real-world scenarios");
  } else {
    recommendations.push("Excellent mastery! Help peers with this concept");
    recommendations.push("Explore advanced applications of this concept");
    recommendations.push("Consider additional enrichment materials");
  }
  
  return recommendations;
};

const generateConcepts = (objectiveName: string): string[] => {
  // Extract key concepts from the objective name
  const name = objectiveName.toLowerCase();
  const concepts = [];
  
  if (name.includes("quadratic")) concepts.push("quadratic-equations", "algebraic-manipulation");
  if (name.includes("factor")) concepts.push("factoring", "polynomials");
  if (name.includes("graph")) concepts.push("graphing", "coordinate-system");
  if (name.includes("equation")) concepts.push("equation-solving", "algebraic-operations");
  if (name.includes("function")) concepts.push("functions", "domain-range");
  
  return concepts.length > 0 ? concepts : ["general-mathematics"];
};

export default function LearningGaps({ studentId, subjectId, className = "" }: LearningGapsProps) {
  const { data: rawLearningGaps = [], isLoading } = useQuery({
    queryKey: ["/api/students", studentId, "learning-gaps"],
    queryFn: () => fetch(`/api/students/${studentId}/learning-gaps?subjectId=${subjectId}`).then(res => res.json()),
    enabled: !!studentId && !!subjectId
  });

  // Convert backend data to component format and add recommendations
  const learningGaps: LearningGap[] = rawLearningGaps.map((gap: any) => {
    const masteryPercentage = gap.questionsAttempted > 0 ? (gap.questionsCorrect / gap.questionsAttempted) * 100 : 0;
    
    let severity: 'critical' | 'moderate' | 'minor' | 'mastered';
    if (masteryPercentage >= 80) severity = 'mastered';
    else if (masteryPercentage >= 60) severity = 'minor';
    else if (masteryPercentage >= 40) severity = 'moderate'; 
    else severity = 'critical';

    // Generate personalized recommendations based on performance
    const recommendations = generateRecommendations(gap, masteryPercentage);
    const concepts = generateConcepts(gap.objectiveName);

    return {
      id: gap.learningObjectiveId,
      objectiveName: gap.objectiveName,
      masteryLevel: Math.round(masteryPercentage),
      questionsAttempted: gap.questionsAttempted || 0,
      questionsCorrect: gap.questionsCorrect || 0,
      averageScore: gap.averageScore || 0,
      severity,
      concepts,
      recommendations
    };
  });

  // Backup mock data if no real data available (for development)
  const mockGaps: LearningGap[] = learningGaps.length === 0 ? [
    {
      id: "gap-1",
      objectiveName: "Apply quadratic formula to solve equations",
      masteryLevel: 35,
      questionsAttempted: 8,
      questionsCorrect: 3,
      averageScore: 37.5,
      severity: "critical",
      concepts: ["quadratic-formula", "equation-solving", "algebraic-manipulation"],
      recommendations: [
        "Practice identifying coefficients a, b, c",
        "Review discriminant calculation",
        "Work through step-by-step examples"
      ]
    },
    {
      id: "gap-2",
      objectiveName: "Factor quadratic expressions",
      masteryLevel: 60,
      questionsAttempted: 6,
      questionsCorrect: 4,
      averageScore: 66.7,
      severity: "moderate",
      concepts: ["factoring", "algebraic-expressions", "polynomials"],
      recommendations: [
        "Focus on factoring with leading coefficient ≠ 1",
        "Practice recognizing special patterns",
        "Use factoring as alternative to quadratic formula"
      ]
    },
    {
      id: "gap-3",
      objectiveName: "Graph quadratic functions",
      masteryLevel: 78,
      questionsAttempted: 5,
      questionsCorrect: 4,
      averageScore: 80,
      severity: "minor",
      concepts: ["graphing", "parabolas", "vertex-form"],
      recommendations: [
        "Practice finding vertex and axis of symmetry",
        "Work on transformations of parent function"
      ]
    },
    {
      id: "gap-4",
      objectiveName: "Solve linear equations",
      masteryLevel: 92,
      questionsAttempted: 10,
      questionsCorrect: 9,
      averageScore: 90,
      severity: "mastered",
      concepts: ["linear-equations", "algebraic-manipulation", "problem-solving"],
      recommendations: [
        "Maintain current level with periodic review"
      ]
    }
  ];

  const getSeverityConfig = (severity: string) => {
    const configs = {
      critical: {
        color: "text-red-800",
        bgColor: "bg-red-50",
        borderColor: "border-red-200",
        badgeColor: "bg-red-100 text-red-800",
        icon: AlertTriangle,
        iconColor: "text-red-600"
      },
      moderate: {
        color: "text-orange-800", 
        bgColor: "bg-orange-50",
        borderColor: "border-orange-200",
        badgeColor: "bg-orange-100 text-orange-800",
        icon: TrendingDown,
        iconColor: "text-orange-600"
      },
      minor: {
        color: "text-yellow-800",
        bgColor: "bg-yellow-50", 
        borderColor: "border-yellow-200",
        badgeColor: "bg-yellow-100 text-yellow-800",
        icon: Target,
        iconColor: "text-yellow-600"
      },
      mastered: {
        color: "text-green-800",
        bgColor: "bg-green-50",
        borderColor: "border-green-200", 
        badgeColor: "bg-green-100 text-green-800",
        icon: CheckCircle,
        iconColor: "text-green-600"
      }
    };
    return configs[severity as keyof typeof configs] || configs.moderate;
  };

  // Use real data if available, otherwise fall back to mock data
  const finalGaps = learningGaps.length > 0 ? learningGaps : mockGaps;

  const getPriorityGaps = () => {
    return finalGaps
      .filter(gap => gap.severity !== 'mastered')
      .sort((a, b) => {
        const severityOrder = { critical: 3, moderate: 2, minor: 1 };
        return severityOrder[b.severity as keyof typeof severityOrder] - severityOrder[a.severity as keyof typeof severityOrder];
      })
      .slice(0, 3);
  };

  const getMasteredObjectives = () => {
    return finalGaps.filter(gap => gap.severity === 'mastered');
  };

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="space-y-3">
              <div className="h-16 bg-gray-200 rounded"></div>
              <div className="h-16 bg-gray-200 rounded"></div>
              <div className="h-16 bg-gray-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Priority Learning Gaps */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Brain className="h-5 w-5 text-primary" />
            <span>Priority Learning Gaps</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {getPriorityGaps().map((gap) => {
              const config = getSeverityConfig(gap.severity);
              const IconComponent = config.icon;
              
              return (
                <div 
                  key={gap.id}
                  className={`${config.bgColor} ${config.borderColor} border rounded-lg p-4`}
                  data-testid={`learning-gap-${gap.id}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-start space-x-3 flex-1">
                      <IconComponent className={`h-5 w-5 ${config.iconColor} mt-0.5 flex-shrink-0`} />
                      <div className="flex-1">
                        <h4 className={`font-medium ${config.color} mb-1`}>
                          {gap.objectiveName}
                        </h4>
                        <div className="flex items-center space-x-4 text-sm mb-2">
                          <span className={config.color}>
                            Mastery: {gap.masteryLevel}%
                          </span>
                          <span className={config.color}>
                            {gap.questionsCorrect}/{gap.questionsAttempted} correct
                          </span>
                        </div>
                        <Progress 
                          value={gap.masteryLevel} 
                          className="h-2 mb-3"
                          data-testid={`mastery-progress-${gap.id}`}
                        />
                      </div>
                    </div>
                    <Badge className={config.badgeColor}>
                      {gap.severity}
                    </Badge>
                  </div>
                  
                  {/* Concepts */}
                  <div className="flex flex-wrap gap-1 mb-3">
                    {gap.concepts.map((concept, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {concept}
                      </Badge>
                    ))}
                  </div>
                  
                  {/* Recommendations */}
                  <div className={`${config.color}`}>
                    <p className="text-sm font-medium mb-2 flex items-center">
                      <Lightbulb className="h-4 w-4 mr-1" />
                      Recommendations:
                    </p>
                    <ul className="text-sm space-y-1">
                      {gap.recommendations.map((rec, index) => (
                        <li key={index} className="flex items-start space-x-1">
                          <ArrowRight className="h-3 w-3 mt-0.5 flex-shrink-0" />
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
            
            {getPriorityGaps().length === 0 && (
              <div className="text-center py-6">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Great Progress!
                </h3>
                <p className="text-gray-600">
                  No critical learning gaps identified. Keep up the excellent work!
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Mastered Objectives */}
      {getMasteredObjectives().length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span>Mastered Objectives</span>
              <Badge className="bg-green-100 text-green-800">
                {getMasteredObjectives().length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {getMasteredObjectives().map((gap) => (
                <div 
                  key={gap.id}
                  className="bg-green-50 border border-green-200 rounded-lg p-4"
                  data-testid={`mastered-objective-${gap.id}`}
                >
                  <div className="flex items-start space-x-3">
                    <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <h4 className="font-medium text-green-800 mb-1">
                        {gap.objectiveName}
                      </h4>
                      <div className="text-sm text-green-700 mb-2">
                        {gap.questionsCorrect}/{gap.questionsAttempted} correct ({gap.averageScore}% average)
                      </div>
                      <Progress 
                        value={gap.masteryLevel} 
                        className="h-2"
                        data-testid={`mastered-progress-${gap.id}`}
                      />
                    </div>
                    <Badge className="bg-green-100 text-green-800 text-xs">
                      {gap.masteryLevel}%
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" data-testid="button-generate-study-plan">
          <BookOpen className="h-4 w-4 mr-2" />
          Generate Study Plan
        </Button>
        <Button variant="outline" data-testid="button-practice-recommendations">
          <Target className="h-4 w-4 mr-2" />
          Practice Recommendations
        </Button>
        <Button variant="outline" data-testid="button-track-progress">
          <TrendingDown className="h-4 w-4 mr-2" />
          Track Progress
        </Button>
      </div>
    </div>
  );
}
