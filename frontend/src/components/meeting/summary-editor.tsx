'use client';

import { useState, useEffect } from 'react';
import { Editor } from '@/components/editor/editor';
import { useMeetingStore } from '@/stores/meeting-store';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Sparkles, Save, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useDebounce } from '@/hooks/use-debounce';

interface SummaryEditorProps {
  meetingId: string;
}

export function SummaryEditor({ meetingId }: SummaryEditorProps) {
  const { currentSummary, setCurrentSummary, setCurrentEditorContent } = useMeetingStore();
  
  // Format the structured summary into HTML for the editor if raw_editor_content is empty
  const getInitialContent = () => {
    if (currentSummary?.raw_editor_content) {
      return currentSummary.raw_editor_content;
    }
    
    if (!currentSummary) return '';

    let html = '';
    
    if (currentSummary.meeting_memory) {
      const mem = currentSummary.meeting_memory;
      
      // If there's actual context, inject it prominently
      if (mem.whats_new?.length || mem.whats_changed?.length || mem.still_pending?.length) {
        html += `<h2>🧠 Context Engine (Past Meetings)</h2>`;
        
        if (mem.whats_new && mem.whats_new.length > 0) {
          html += `<h3>✨ What's New</h3><ul>`;
          mem.whats_new.forEach((i: string) => html += `<li>${i}</li>`);
          html += `</ul>`;
        }
        
        if (mem.whats_changed && mem.whats_changed.length > 0) {
          html += `<h3>🔄 What Changed / Pivoted</h3><ul>`;
          mem.whats_changed.forEach((i: string) => html += `<li>${i}</li>`);
          html += `</ul>`;
        }
        
        if (mem.still_pending && mem.still_pending.length > 0) {
          html += `<h3>⏳ Still Dragging On</h3><ul>`;
          mem.still_pending.forEach((i: string) => html += `<li>${i}</li>`);
          html += `</ul>`;
        }
        
        html += `<hr />`;
      }
    }
    
    if (currentSummary.meeting_purpose) {
      html += `<h2>Meeting Purpose</h2><p>${currentSummary.meeting_purpose}</p>`;
    }
    
    if (currentSummary.executive_summary) {
      html += `<h2>Executive Summary</h2><p>${currentSummary.executive_summary}</p>`;
    }
    
    if (currentSummary.key_decisions && currentSummary.key_decisions.length > 0) {
      html += `<h2>Key Decisions</h2><ul>`;
      currentSummary.key_decisions.forEach(d => {
        html += `<li>${d}</li>`;
      });
      html += `</ul>`;
    }
    
    if (currentSummary.risks && currentSummary.risks.length > 0) {
      html += `<h2>Risks & Blockers</h2><ul>`;
      currentSummary.risks.forEach(r => {
        html += `<li>${r}</li>`;
      });
      html += `</ul>`;
    }
    
    return html;
  };

  const [content, setContent] = useState(getInitialContent());
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [lastSavedContent, setLastSavedContent] = useState(getInitialContent());

  const debouncedContent = useDebounce(content, 2000);

  useEffect(() => {
    const initial = getInitialContent();
    setContent(initial);
    setLastSavedContent(initial);
    setCurrentEditorContent(initial);
  }, [currentSummary?.id]);

  const handleChange = (newContent: string) => {
    setContent(newContent);
    setCurrentEditorContent(newContent);
    setHasChanges(newContent !== lastSavedContent);
  };

  const handleSave = async (contentToSave: string) => {
    if (!currentSummary) return;
    if (contentToSave === lastSavedContent) return;
    
    setIsSaving(true);
    const { data, error } = await api.put<any>(`/api/summaries/${currentSummary.id}`, {
      raw_editor_content: contentToSave
    });
    
    if (error || !data) {
      toast.error('Failed to save changes');
    } else {
      toast.success('Summary auto-saved');
      setCurrentSummary(data);
      setLastSavedContent(contentToSave);
      setHasChanges(false);
    }
    setIsSaving(false);
  };

  // Auto-save effect
  useEffect(() => {
    if (debouncedContent && debouncedContent !== lastSavedContent && hasChanges) {
      handleSave(debouncedContent);
    }
  }, [debouncedContent]);

  const handleAIPolish = async () => {
    if (!currentSummary) return;
    
    setIsSaving(true); // Reusing isSaving for UI state
    const { data, error } = await api.post<any>(`/api/summaries/${currentSummary.id}/ai-improve`, {
      instruction: "Fix grammar, improve clarity, and make it sound highly professional while keeping all factual information exactly the same."
    });
    
    if (error || !data) {
      toast.error('AI Polish failed');
    } else {
      toast.success('AI perfectly polished your summary!');
      setCurrentSummary(data);
      setContent(data.raw_editor_content);
      setLastSavedContent(data.raw_editor_content);
      setHasChanges(false);
    }
    setIsSaving(false);
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          AI Summary
        </h2>
        <div className="flex gap-2 items-center">
          <Button variant="secondary" size="sm" onClick={handleAIPolish} disabled={isSaving}>
            <Sparkles className="w-3.5 h-3.5 mr-1 text-primary" />
            AI Polish
          </Button>
          
          <div className="w-px h-4 bg-border mx-1" />
          
          {hasChanges && <span className="text-xs text-muted-foreground mr-2">Unsaved changes...</span>}
          {!hasChanges && !isSaving && lastSavedContent && <span className="text-xs text-muted-foreground mr-2">All changes saved</span>}
          <Button variant="outline" size="sm" onClick={() => {
            setContent(lastSavedContent);
            setHasChanges(false);
          }} disabled={!hasChanges}>
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            Discard
          </Button>
          <Button size="sm" onClick={() => handleSave(content)} disabled={!hasChanges || isSaving}>
            <Save className="w-3.5 h-3.5 mr-1" />
            {isSaving ? 'Saving...' : 'Save Now'}
          </Button>
        </div>
      </div>
      
      <div className="flex-1 min-h-[400px]">
        <Editor 
          initialContent={content} 
          onChange={handleChange} 
          className="h-full"
          meetingId={meetingId}
        />
      </div>
    </div>
  );
}
