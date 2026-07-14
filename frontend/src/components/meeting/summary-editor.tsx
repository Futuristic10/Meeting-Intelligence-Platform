'use client';

import { useState, useEffect } from 'react';
import { Editor } from '@/components/editor/editor';
import { useMeetingStore } from '@/stores/meeting-store';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Sparkles, Save, RotateCcw, FileText, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useDebounce } from '@/hooks/use-debounce';

interface SummaryEditorProps {
  meetingId: string;
}

export function SummaryEditor({ meetingId }: SummaryEditorProps) {
  const { currentSummary, setCurrentSummary, setCurrentEditorContent } = useMeetingStore();
  const [viewMode, setViewMode] = useState<'summary' | 'mom'>('mom');
  
  // Format the structured summary into HTML for the editor if raw_editor_content is empty
  const getInitialContent = (mode: 'summary' | 'mom') => {
    if (!currentSummary) return '';
    
    if (mode === 'mom' && currentSummary.mom_content) {
      return currentSummary.mom_content;
    }
    
    if (mode === 'summary' && currentSummary.raw_editor_content) {
      return currentSummary.raw_editor_content;
    }
    
    // Default fallback to rendering summary
    if (mode === 'mom') return ''; // Empty MoM initially
    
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

  const initialMode = currentSummary?.mom_content ? 'mom' : 'summary';
  const [content, setContent] = useState(getInitialContent(initialMode));
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [lastSavedContent, setLastSavedContent] = useState(getInitialContent(initialMode));
  const [isGeneratingMom, setIsGeneratingMom] = useState(false);

  useEffect(() => {
    if (!currentSummary) return;
    const mode = currentSummary.mom_content ? 'mom' : 'summary';
    setViewMode(mode);
    const initial = getInitialContent(mode);
    setContent(initial);
    setLastSavedContent(initial);
    setCurrentEditorContent(initial);
  }, [currentSummary?.id]);

  const debouncedContent = useDebounce(content, 2000);

  const handleChange = (newContent: string) => {
    setContent(newContent);
    setCurrentEditorContent(newContent);
    setHasChanges(newContent !== lastSavedContent);
  };

  const handleSave = async (contentToSave: string) => {
    if (!currentSummary) return;
    if (contentToSave === lastSavedContent) return;
    
    setIsSaving(true);
    const updatePayload = viewMode === 'mom' 
      ? { mom_content: contentToSave }
      : { raw_editor_content: contentToSave };
      
    const { data, error } = await api.put<any>(`/api/summaries/${currentSummary.id}`, updatePayload);
    
    if (error || !data) {
      toast.error('Failed to save changes');
    } else {
      toast.success(`${viewMode === 'mom' ? 'MoM' : 'Summary'} auto-saved`);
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
    
    setIsSaving(true); 
    const { data, error } = await api.post<any>(`/api/summaries/${currentSummary.id}/ai-improve`, {
      instruction: "Fix grammar, improve clarity, and make it sound highly professional while keeping all factual information exactly the same."
    });
    
    if (error || !data) {
      toast.error('AI Polish failed');
    } else {
      toast.success('AI perfectly polished your content!');
      setCurrentSummary(data);
      
      // Update local state based on what got updated. The backend ai-improve currently only updates raw_editor_content. 
      // If we are in MoM mode, the polish would need a different endpoint or we just disable it for MoM.
      // Assuming it works for both in a real setup, but here we just refresh mode.
      const updatedContent = viewMode === 'mom' ? data.mom_content : data.raw_editor_content;
      if (updatedContent) {
        setContent(updatedContent);
        setLastSavedContent(updatedContent);
        setHasChanges(false);
      }
    }
    setIsSaving(false);
  };

  const handleGenerateMom = async () => {
    if (!currentSummary) return;
    
    setIsGeneratingMom(true);
    toast.info('Generating official Minutes of Meeting...');
    
    const { data, error } = await api.post<any>(`/api/summaries/${currentSummary.id}/generate-mom`);
    
    if (error || !data) {
      toast.error('Failed to generate MoM');
    } else {
      toast.success('Official MoM generated successfully!');
      setCurrentSummary(data);
      setViewMode('mom');
      setContent(data.mom_content);
      setLastSavedContent(data.mom_content);
      setCurrentEditorContent(data.mom_content);
      setHasChanges(false);
    }
    setIsGeneratingMom(false);
  };

  const toggleViewMode = () => {
    const newMode = viewMode === 'summary' ? 'mom' : 'summary';
    setViewMode(newMode);
    const newContent = getInitialContent(newMode);
    setContent(newContent);
    setLastSavedContent(newContent);
    setCurrentEditorContent(newContent);
    setHasChanges(false);
  };

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            {viewMode === 'mom' ? <FileText className="w-4 h-4 text-primary" /> : <Sparkles className="w-4 h-4 text-primary" />}
            {viewMode === 'mom' ? 'Official MoM' : 'Rough Summary'}
          </h2>
          
          {currentSummary?.mom_content && (
            <div className="bg-muted/50 p-1 rounded-md flex">
              <Button 
                variant={viewMode === 'summary' ? 'secondary' : 'ghost'} 
                size="sm" 
                className="h-7 text-xs"
                onClick={() => viewMode !== 'summary' && toggleViewMode()}
              >
                Rough Summary
              </Button>
              <Button 
                variant={viewMode === 'mom' ? 'secondary' : 'ghost'} 
                size="sm" 
                className="h-7 text-xs"
                onClick={() => viewMode !== 'mom' && toggleViewMode()}
              >
                Official MoM
              </Button>
            </div>
          )}
        </div>
        
        <div className="flex gap-2 items-center">
          {!currentSummary?.mom_content && (
            <Button 
              className="bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20" 
              size="sm" 
              onClick={handleGenerateMom} 
              disabled={isGeneratingMom}
            >
              {isGeneratingMom ? <Sparkles className="w-3.5 h-3.5 mr-1 animate-pulse" /> : <CheckCircle2 className="w-3.5 h-3.5 mr-1" />}
              {isGeneratingMom ? 'Generating...' : 'Finalize & Generate MoM'}
            </Button>
          )}

          {viewMode === 'summary' && (
            <Button variant="secondary" size="sm" onClick={handleAIPolish} disabled={isSaving}>
              <Sparkles className="w-3.5 h-3.5 mr-1 text-primary" />
              AI Polish
            </Button>
          )}
          
          <div className="w-px h-4 bg-border mx-1" />
          
          {hasChanges && <span className="text-xs text-muted-foreground mr-2">Unsaved changes...</span>}
          {!hasChanges && !isSaving && lastSavedContent && <span className="text-xs text-muted-foreground mr-2">All changes saved</span>}
          
          {hasChanges && (
            <Button variant="outline" size="sm" onClick={() => {
              setContent(lastSavedContent);
              setHasChanges(false);
            }} disabled={!hasChanges}>
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Discard
            </Button>
          )}
          
          {hasChanges && (
            <Button size="sm" onClick={() => handleSave(content)} disabled={!hasChanges || isSaving}>
              <Save className="w-3.5 h-3.5 mr-1" />
              {isSaving ? 'Saving...' : 'Save Now'}
            </Button>
          )}
        </div>
      </div>
      
      <div className="flex-1 min-h-[400px]">
        {viewMode === 'mom' && !currentSummary?.mom_content && !content ? (
           <div className="h-full flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed border-border/50 rounded-xl bg-muted/10">
             <FileText className="w-12 h-12 mb-4 opacity-20 text-primary" />
             <p className="mb-4 text-sm text-center max-w-md">The Official Minutes of Meeting have not been generated yet. Review the rough summary and action items, then click Finalize to generate the MoM.</p>
             <Button onClick={handleGenerateMom} disabled={isGeneratingMom}>
               {isGeneratingMom ? 'Generating...' : 'Generate MoM Now'}
             </Button>
           </div>
        ) : (
          <Editor 
            key={viewMode}
            initialContent={content} 
            onChange={handleChange} 
            className="h-full"
            meetingId={meetingId}
          />
        )}
      </div>
    </div>
  );
}
