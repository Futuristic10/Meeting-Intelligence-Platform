'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMeetingStore } from '@/stores/meeting-store';
import { Target, AlertCircle, Lightbulb } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function InsightsWidget({ meetingId }: { meetingId: string }) {
  const { currentSummary } = useMeetingStore();
  
  if (!currentSummary) return null;
  
  const hasDecisions = currentSummary.decision_register && currentSummary.decision_register.length > 0;
  const hasIssues = currentSummary.open_issues && currentSummary.open_issues.length > 0;
  const hasSteps = currentSummary.suggested_next_steps && currentSummary.suggested_next_steps.length > 0;

  if (!hasDecisions && !hasIssues && !hasSteps) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {hasDecisions && (
        <Card className="surface-elevated border-green-500/20 bg-green-50/30 dark:bg-green-950/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-green-700 dark:text-green-500">
              <Target className="w-4 h-4" />
              Decision Register
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {currentSummary.decision_register!.map((d: any, i: number) => (
              <div key={i} className="text-sm bg-background p-2 rounded-md shadow-sm border border-border/50">
                <span className="font-medium">{d.decision}</span>
                {d.date && <div className="text-xs text-muted-foreground mt-1">Date: {d.date}</div>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {hasIssues && (
        <Card className="surface-elevated border-amber-500/20 bg-amber-50/30 dark:bg-amber-950/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-amber-700 dark:text-amber-500">
              <AlertCircle className="w-4 h-4" />
              Open Issues
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {currentSummary.open_issues!.map((issue: any, i: number) => (
              <div key={i} className="text-sm bg-background p-2 rounded-md shadow-sm border border-border/50">
                <div className="flex justify-between items-start gap-2">
                  <span className="font-medium">{issue.issue}</span>
                  <Badge variant="outline" className="text-[10px] capitalize shrink-0 py-0 text-amber-600 border-amber-200">
                    {issue.status}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {hasSteps && (
        <Card className="surface-elevated border-blue-500/20 bg-blue-50/30 dark:bg-blue-950/10">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2 text-blue-700 dark:text-blue-500">
              <Lightbulb className="w-4 h-4" />
              Suggested Next Steps
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <ul className="list-disc pl-4 space-y-1">
              {currentSummary.suggested_next_steps!.map((step: string, i: number) => (
                <li key={i} className="text-sm text-foreground/80">{step}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
