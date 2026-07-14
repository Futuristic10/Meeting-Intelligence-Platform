import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Download, Share2, Mail, FileText, Copy } from 'lucide-react';
import { useMeetingStore } from '@/stores/meeting-store';
import { toast } from 'sonner';

export function ExportDropdown({ meetingId }: { meetingId: string }) {
  const { currentMeeting, currentEditorContent } = useMeetingStore();

  const handleDownloadDocx = () => {
    // We navigate to the download URL which will trigger the browser to download the file
    window.open(`http://localhost:8000/api/meetings/${meetingId}/export/docx`, '_blank');
    toast.success('Downloading DOCX...');
  };

  const handleCopyText = () => {
    if (!currentEditorContent) {
      toast.error('No summary to copy');
      return;
    }
    // Create a temporary element to extract just the text from HTML
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = currentEditorContent;
    const plainText = tempDiv.textContent || tempDiv.innerText || "";
    
    navigator.clipboard.writeText(plainText);
    toast.success('Summary copied to clipboard');
  };

  const handlePrepareEmail = async () => {
    if (!currentMeeting || !currentEditorContent) {
      toast.error('No content to email');
      return;
    }
    
    try {
      const emailHtml = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto;">
          <h2 style="color: #4f46e5; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">Minutes of Meeting: ${currentMeeting.title}</h2>
          <p>Hi team,</p>
          <p>Please find the minutes and key takeaways from our recent meeting below.</p>
          <div style="background-color: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0; border: 1px solid #e5e7eb;">
            ${currentEditorContent}
          </div>
          <p>Best regards,</p>
          <p><strong>Meeting Intelligence Platform</strong></p>
        </div>
      `;
      
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = currentEditorContent;
      const plainText = tempDiv.textContent || tempDiv.innerText || "";
      
      const emailPlain = `Minutes of Meeting: ${currentMeeting.title}\n\nHi team,\n\nPlease find the minutes of our recent meeting below.\n\n---\n${plainText}\n---\n\nBest regards,\nMeeting Intelligence Platform`;
      
      const blobHtml = new Blob([emailHtml], { type: "text/html" });
      const blobText = new Blob([emailPlain], { type: "text/plain" });
      
      const data = [new ClipboardItem({ "text/html": blobHtml, "text/plain": blobText })];
      await navigator.clipboard.write(data);
      
      toast.success('Email-ready MoM copied! Paste directly into Gmail/Outlook.', {
        duration: 5000,
      });
    } catch (err) {
      console.error('Clipboard copy failed:', err);
      const fallbackDiv = document.createElement("div");
      fallbackDiv.innerHTML = currentEditorContent;
      const fallbackText = fallbackDiv.textContent || fallbackDiv.innerText || "";
      
      const subject = encodeURIComponent(`Minutes of Meeting: ${currentMeeting.title}`);
      const body = encodeURIComponent(`Hi team,\n\nPlease find the minutes of our recent meeting below.\n\n---\n${fallbackText}\n---\n\nBest regards`);
      window.location.href = `mailto:?subject=${subject}&body=${body}`;
      toast.info('Opened default email client (Plain text only)');
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button onClick={handlePrepareEmail} size="sm" className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-md transition-all hover:shadow-lg">
        <Mail className="w-4 h-4" />
        Copy Email Format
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
          <DropdownMenuItem onClick={handleDownloadDocx}>
            <FileText className="mr-2 h-4 w-4" />
            <span>Download as DOCX</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
