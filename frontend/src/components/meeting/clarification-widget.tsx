import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { HelpCircle, Check, Sparkles } from 'lucide-react';
import { useMeetingStore } from '@/stores/meeting-store';
import { api } from '@/lib/api';
import { toast } from 'sonner';

export function ClarificationWidget({ meetingId }: { meetingId: string }) {
  const { currentSummary, setCurrentSummary } = useMeetingStore();
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [resolving, setResolving] = useState<Record<number, boolean>>({});

  if (!currentSummary?.ai_clarification_questions) {
    return null;
  }

  let questions = [];
  try {
    questions = typeof currentSummary.ai_clarification_questions === 'string'
      ? JSON.parse(currentSummary.ai_clarification_questions)
      : currentSummary.ai_clarification_questions;
  } catch (e) {
    return null;
  }

  if (!questions || questions.length === 0) return null;

  const handleResolve = async (idx: number, questionText: string) => {
    const answer = answers[idx];
    if (!answer?.trim()) return;

    setResolving(prev => ({ ...prev, [idx]: true }));
    
    // We will append this answered question to the TipTap editor content
    // and ideally the backend could trigger a partial rewrite, but for MVP
    // we just append it to the raw_editor_content as a resolved item.
    
    const resolvedHtml = `
      <div class="resolved-clarification" style="background-color: #f8fafc; padding: 12px; border-left: 3px solid #3b82f6; margin-bottom: 16px;">
        <p><strong>Q: ${questionText}</strong></p>
        <p>A: ${answer}</p>
      </div>
    `;

    const updatedContent = (currentSummary.raw_editor_content || '') + resolvedHtml;
    
    // Remove the question from the list
    const updatedQuestions = questions.filter((_: any, i: number) => i !== idx);
    
    const { data, error } = await api.put<any>(`/api/summaries/${currentSummary.id}`, {
      raw_editor_content: updatedContent,
      ai_clarification_questions: JSON.stringify(updatedQuestions)
    });

    if (error || !data) {
      toast.error('Failed to resolve question');
    } else {
      toast.success('Clarification added to meeting notes');
      setCurrentSummary(data);
    }
    
    setResolving(prev => ({ ...prev, [idx]: false }));
  };

  return (
    <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-900/50 dark:bg-blue-950/20">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2 text-blue-700 dark:text-blue-400">
          <Sparkles className="w-5 h-5" />
          AI Clarifications Needed
        </CardTitle>
        <CardDescription className="text-blue-600/80 dark:text-blue-400/80">
          The AI detected some ambiguities during the meeting. Please clarify them below to improve the MoM.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {questions.map((q: any, idx: number) => (
          <div key={idx} className="bg-background rounded-lg p-4 border shadow-sm">
            <div className="flex gap-3">
              <HelpCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-sm">{q.question}</p>
                {q.context && (
                  <p className="text-xs text-muted-foreground mt-1">Context: "{q.context}"</p>
                )}
                
                <div className="mt-3 flex gap-2">
                  <Textarea 
                    placeholder="Provide clarification..." 
                    className="min-h-[60px] text-sm resize-none"
                    value={answers[idx] || ''}
                    onChange={(e) => setAnswers(prev => ({ ...prev, [idx]: e.target.value }))}
                  />
                </div>
                <div className="mt-2 flex justify-end">
                  <Button 
                    size="sm" 
                    onClick={() => handleResolve(idx, q.question)}
                    disabled={!answers[idx]?.trim() || resolving[idx]}
                  >
                    {resolving[idx] ? 'Resolving...' : (
                      <>
                        <Check className="w-4 h-4 mr-1" />
                        Resolve & Add to Notes
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
