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

  const handlePrepareEmail = () => {
    if (!currentMeeting || !currentEditorContent) {
      toast.error('No content to email');
      return;
    }
    
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = currentEditorContent;
    const plainText = tempDiv.textContent || tempDiv.innerText || "";
    
    const subject = encodeURIComponent(`Minutes of Meeting: ${currentMeeting.title}`);
    const body = encodeURIComponent(`Hi team,\n\nPlease find the minutes of our recent meeting below.\n\n---\n${plainText}\n---\n\nBest regards`);
    
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  return (
    <div className="flex items-center gap-2">
      <Button onClick={handlePrepareEmail} size="sm" className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-md">
        <Mail className="w-4 h-4" />
        Email MoM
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
