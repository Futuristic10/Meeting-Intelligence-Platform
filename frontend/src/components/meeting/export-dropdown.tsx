import { useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Download, Share2, FileText, Copy, Sparkles, Loader2, FileCheck } from 'lucide-react';
import { useMeetingStore } from '@/stores/meeting-store';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export function ExportDropdown({ meetingId }: { meetingId: string }) {
  const { currentMeeting, currentEditorContent, setCurrentEditorContent } = useMeetingStore();
  const [isFinalizeOpen, setIsFinalizeOpen] = useState(false);
  const [isPolishing, setIsPolishing] = useState(false);

  const [emailSubject, setEmailSubject] = useState(`Minutes of Meeting: ${currentMeeting?.title || ''}`);

  const downloadFile = async (url: string, filename: string) => {
    toast.loading(`Downloading ${filename}...`, { id: 'download' });
    const { blob, error } = await api.download(url, 'POST', { content: currentEditorContent || '' });
    if (error || !blob) {
      toast.error('Download failed. Ensure you have the right permissions.', { id: 'download' });
      return;
    }
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
    toast.success('Download complete!', { id: 'download' });
  };

  const handleDownloadDocx = () => {
    downloadFile(`/api/meetings/${meetingId}/export/docx`, `${currentMeeting?.title || 'Meeting'}_MoM.docx`);
  };

  const handleDownloadPdf = () => {
    downloadFile(`/api/meetings/${meetingId}/export/pdf`, `${currentMeeting?.title || 'Meeting'}_MoM.pdf`);
  };

  const handleCopyText = () => {
    if (!currentEditorContent) {
      toast.error('No summary to copy');
      return;
    }
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = currentEditorContent;
    const plainText = tempDiv.textContent || tempDiv.innerText || "";
    
    navigator.clipboard.writeText(plainText);
    toast.success('Summary copied to clipboard');
  };

  const handlePolish = async (instruction: string) => {
    if (!currentEditorContent) return;
    setIsPolishing(true);
    const { data, error } = await api.post<any>(`/api/meetings/${meetingId}/polish`, {
      text: currentEditorContent,
      instruction
    });
    setIsPolishing(false);

    if (error) {
      toast.error('Failed to polish text');
    } else if (data?.rewritten_text) {
      setCurrentEditorContent(data.rewritten_text);
      toast.success('MoM updated!');
    }
  };

  const handleCopyMoM = async () => {
    if (!currentMeeting || !currentEditorContent) {
      toast.error('No content to copy');
      return;
    }
    
    try {
      const momHtml = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 800px;">
          <h2 style="color: #4f46e5; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">${emailSubject}</h2>
          <p>Hi team,</p>
          <p>Please find the minutes and key takeaways from our recent meeting below.</p>
          <div style="margin-top: 20px; background-color: #f9fafb; padding: 20px; border-radius: 8px; border: 1px solid #e5e7eb;">
            ${currentEditorContent}
          </div>
          <p>Best regards,</p>
          <p><strong>Meeting Intelligence Platform</strong></p>
        </div>
      `;
      
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = currentEditorContent
        .replace(/<br\s*[\/]?>/gi, '\n')
        .replace(/<\/p>/gi, '\n\n')
        .replace(/<li>/gi, '• ')
        .replace(/<\/li>/gi, '\n')
        .replace(/<\/h[1-6]>/gi, '\n\n');
      const plainText = (tempDiv.textContent || tempDiv.innerText || "").trim().replace(/\n{3,}/g, '\n\n');
      
      const momPlain = `Subject: ${emailSubject}\n\nHi team,\n\nPlease find the minutes of our recent meeting below.\n\n---\n${plainText}\n---\n\nBest regards,\nMeeting Intelligence Platform`;
      
      const blobHtml = new Blob([momHtml], { type: "text/html" });
      const blobText = new Blob([momPlain], { type: "text/plain" });
      
      const data = [new ClipboardItem({ "text/html": blobHtml, "text/plain": blobText })];
      await navigator.clipboard.write(data);
      
      toast.success('Final MoM copied to clipboard! Ready to paste into email.');
      setIsFinalizeOpen(false);
    } catch (err) {
      console.error('Clipboard copy failed:', err);
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = currentEditorContent;
      const plainText = tempDiv.textContent || tempDiv.innerText || "";
      navigator.clipboard.writeText(`Minutes of Meeting: ${currentMeeting.title}\n\nHi team,\n\nPlease find the minutes of our recent meeting below.\n\n---\n${plainText}\n---\n\nBest regards`);
      toast.success('Plain text MoM copied to clipboard');
      setIsFinalizeOpen(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button onClick={() => setIsFinalizeOpen(true)} size="sm" className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition-all hover:shadow-lg">
        <FileCheck className="w-4 h-4" />
        Finalize MoM
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
          <Share2 className="w-4 h-4" />
          More Export
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onClick={handleCopyText}>
            <Copy className="mr-2 h-4 w-4" />
            <span>Copy to Clipboard</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleDownloadPdf}>
            <FileText className="mr-2 h-4 w-4 text-red-500" />
            <span>Download as PDF</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleDownloadDocx}>
            <FileText className="mr-2 h-4 w-4 text-blue-500" />
            <span>Download as DOCX</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isFinalizeOpen} onOpenChange={setIsFinalizeOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Finalize Email Format</DialogTitle>
            <DialogDescription>
              Review your MoM email before copying. Use AI to quickly restyle or summarize it.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">Subject</label>
              <input 
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">Body Content</label>
              <div className="p-4 bg-muted/50 rounded-md max-h-[250px] overflow-y-auto text-sm border shadow-inner">
                <div dangerouslySetInnerHTML={{ __html: currentEditorContent || '<i>No content</i>' }} />
              </div>
            </div>
            
            <div className="flex items-center gap-2 mt-2 pt-2 border-t border-border/50">
              <span className="text-xs font-medium text-muted-foreground mr-auto flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-indigo-500" /> AI Rewrite:
              </span>
              <Button 
                variant="secondary" 
                size="sm" 
                onClick={() => handlePolish("Make this concise, shorter, and act like a brief executive summary.")}
                disabled={isPolishing}
                className="gap-2"
              >
                {isPolishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-blue-500" />}
                Make Shorter
              </Button>
              <Button 
                variant="secondary" 
                size="sm" 
                onClick={() => handlePolish("Restyle this to be highly professional, structured, and formal.")}
                disabled={isPolishing}
                className="gap-2"
              >
                {isPolishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-amber-500" />}
                Professional Style
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFinalizeOpen(false)}>Cancel</Button>
            <Button onClick={handleCopyMoM} className="gap-2">
              <Copy className="w-4 h-4" />
              Copy Final Email format
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
