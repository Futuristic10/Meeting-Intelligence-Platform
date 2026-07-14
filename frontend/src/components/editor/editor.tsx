'use client';

import { useEditor, EditorContent, BubbleMenu } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import { Toolbar } from './toolbar';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { Sparkles, Loader2, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EditorProps {
  initialContent?: string;
  onChange?: (content: string) => void;
  editable?: boolean;
  className?: string;
  meetingId?: string;
}

export function Editor({ initialContent = '', onChange, editable = true, className, meetingId }: EditorProps) {
  const searchParams = useSearchParams();
  const search = searchParams?.get('search');
  const type = searchParams?.get('type');

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Placeholder.configure({
        placeholder: 'Start typing here or use AI commands...',
        emptyEditorClass: 'is-editor-empty',
      }),
      Underline,
      Highlight.configure({
        multicolor: false,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-primary underline cursor-pointer',
        },
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
    ],
    content: initialContent,
    editable,
    onUpdate: ({ editor }) => {
      if (onChange) onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm dark:prose-invert focus:outline-none min-h-[200px] max-w-none px-4 py-3',
      },
    },
    immediatelyRender: false,
  });

  // Keep content in sync if it changes externally
  useEffect(() => {
    if (editor && initialContent && editor.getHTML() !== initialContent) {
      // Only update if it's vastly different or first load to avoid cursor jumping
      // For a real app, a proper diffing or version comparison is better
      const current = editor.getHTML();
      if (current === '<p></p>' || current === '') {
        editor.commands.setContent(initialContent);
      }
    }
  }, [editor, initialContent]);

  // Handle Search Result Scrolling
  useEffect(() => {
    if (editor && type === 'summary' && search) {
      setTimeout(() => {
        const textContent = editor.state.doc.textContent.toLowerCase();
        if (textContent.includes(search.toLowerCase())) {
          editor.view.dom.scrollIntoView({ behavior: 'smooth', block: 'center' });
          
          // Best-effort native text selection if available
          try {
            if ((window as any).find) {
              window.getSelection()?.removeAllRanges();
              (window as any).find(search, false, false, true, false, true, false);
            }
          } catch (e) {
            // Ignore if window.find fails
          }
        }
      }, 500);
    }
  }, [editor, type, search]);

  const [isPolishing, setIsPolishing] = useState(false);

  const handleRewrite = async (instruction: string) => {
    if (!meetingId || !editor) return;
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to, '\n');
    if (!selectedText) return;

    setIsPolishing(true);
    const toastId = toast.loading(`AI is rewriting text...`);
    
    const { data, error } = await api.post<any>(`/api/meetings/${meetingId}/polish`, {
      text: selectedText,
      instruction
    });

    if (error || !data) {
      toast.error('AI rewrite failed', { id: toastId });
    } else {
      editor.chain().focus().deleteSelection().insertContent(data.rewritten_text).run();
      toast.success('Text rewritten!', { id: toastId });
    }
    setIsPolishing(false);
  };

  if (!editor) {
    return null;
  }

  const aiOptions = [
    { label: 'Shorter', instruction: 'Make it shorter and more concise' },
    { label: 'Professional', instruction: 'Make it sound highly professional' },
    { label: 'Client Friendly', instruction: 'Make it client friendly and polite' },
    { label: 'Formal', instruction: 'Make it formal' },
    { label: 'Bullet Points', instruction: 'Format it as a clean list of bullet points' }
  ];

  return (
    <div className={cn('tiptap-editor border border-border rounded-xl bg-background overflow-hidden flex flex-col', className)}>
      {editable && <Toolbar editor={editor} />}
      {editable && editor && (
        <BubbleMenu editor={editor} tippyOptions={{ duration: 100 }} className="flex overflow-hidden items-center bg-background border border-border shadow-md rounded-lg divide-x divide-border">
          <div className="flex items-center px-2 py-1 bg-primary/5 text-primary">
            {isPolishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
          </div>
          {aiOptions.map((opt) => (
            <button
              key={opt.label}
              disabled={isPolishing}
              onClick={() => handleRewrite(opt.instruction)}
              className="px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors disabled:opacity-50"
            >
              {opt.label}
            </button>
          ))}
        </BubbleMenu>
      )}
      <div className="flex-1 overflow-y-auto cursor-text bg-background" onClick={() => editor.commands.focus()}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
