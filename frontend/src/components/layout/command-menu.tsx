'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUiStore } from '@/stores/ui-store';
import { api } from '@/lib/api';
import { useTheme } from 'next-themes';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { CommandInput } from '@/components/ui/command';
import { FileAudio, Sun, Moon, LayoutDashboard, FileText, Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import { useDebounce } from '@/hooks/use-debounce';

interface SearchMatch {
  type: string;
  snippet: string;
  item_id?: string;
}

interface SearchResult {
  meeting_id: string;
  meeting_title: string;
  matches: SearchMatch[];
}

export function CommandMenu() {
  const router = useRouter();
  const { commandOpen, setCommandOpen, setUploadDialogOpen } = useUiStore();
  const { setTheme } = useTheme();
  
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [commandOpen, setCommandOpen]);

  useEffect(() => {
    async function search() {
      if (debouncedQuery.length < 2) {
        setResults([]);
        return;
      }
      setIsSearching(true);
      const { data } = await api.get<{results: SearchResult[]}>(`/api/meetings/search?q=${encodeURIComponent(debouncedQuery)}`);
      if (data) {
        setResults(data.results);
      }
      setIsSearching(false);
    }
    search();
  }, [debouncedQuery]);

  const runCommand = (command: () => void) => {
    setCommandOpen(false);
    command();
  };

  const getMatchIcon = (type: string) => {
    switch (type) {
      case 'transcript': return <FileAudio className="mr-2 h-4 w-4 text-blue-500" />;
      case 'summary': return <Sparkles className="mr-2 h-4 w-4 text-purple-500" />;
      case 'action_item': return <CheckCircle2 className="mr-2 h-4 w-4 text-orange-500" />;
      default: return <FileText className="mr-2 h-4 w-4" />;
    }
  };

  return (
    <CommandDialog open={commandOpen} onOpenChange={setCommandOpen} shouldFilter={false}>
      <CommandInput 
        placeholder="Type a command or search across all meetings..." 
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>
          {isSearching ? (
            <div className="py-6 text-center text-sm flex items-center justify-center text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Searching...
            </div>
          ) : (
            "No results found."
          )}
        </CommandEmpty>
        
        {query.length >= 2 && results.length > 0 && (
          <CommandGroup heading="Search Results">
            {results.map((result) => (
              result.matches.map((match, idx) => (
                <CommandItem
                  key={`${result.meeting_id}-${idx}`}
                  onSelect={() => runCommand(() => router.push(`/meetings/${result.meeting_id}?search=${encodeURIComponent(query)}&type=${match.type}`))}
                >
                  {getMatchIcon(match.type)}
                  <div className="flex flex-col">
                    <span className="font-medium text-sm">{result.meeting_title}</span>
                    <span className="text-xs text-muted-foreground truncate max-w-[300px] sm:max-w-[400px]">
                      {match.snippet}
                    </span>
                  </div>
                </CommandItem>
              ))
            ))}
          </CommandGroup>
        )}

        {query.length < 2 && (
          <>
            <CommandGroup heading="Actions">
              <CommandItem onSelect={() => runCommand(() => setUploadDialogOpen(true))}>
                <FileAudio className="mr-2 h-4 w-4" />
                <span>New Meeting</span>
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Navigation">
              <CommandItem onSelect={() => runCommand(() => router.push('/'))}>
                <LayoutDashboard className="mr-2 h-4 w-4" />
                <span>Dashboard</span>
              </CommandItem>
              <CommandItem onSelect={() => runCommand(() => router.push('/meetings'))}>
                <FileText className="mr-2 h-4 w-4" />
                <span>All Meetings</span>
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Theme">
              <CommandItem onSelect={() => runCommand(() => setTheme('light'))}>
                <Sun className="mr-2 h-4 w-4" />
                <span>Light Mode</span>
              </CommandItem>
              <CommandItem onSelect={() => runCommand(() => setTheme('dark'))}>
                <Moon className="mr-2 h-4 w-4" />
                <span>Dark Mode</span>
              </CommandItem>
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
