'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import type { MomTemplate } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FileText, Plus, Search, Trash2, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<MomTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Dialog state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({ name: '', category: 'general', structure: '' });

  const fetchTemplates = async () => {
    setIsLoading(true);
    const { data } = await api.get<MomTemplate[]>('/api/templates');
    if (data) setTemplates(data);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleCreate = async () => {
    if (!formData.name || !formData.structure) {
      toast.error('Name and structure are required');
      return;
    }
    
    setIsSubmitting(true);
    const { data, error } = await api.post<MomTemplate>('/api/templates', formData);
    
    if (error || !data) {
      toast.error('Failed to create template');
    } else {
      toast.success('Template created successfully');
      setIsDialogOpen(false);
      setFormData({ name: '', category: 'general', structure: '' });
      fetchTemplates();
    }
    setIsSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await api.delete(`/api/templates/${id}`);
    if (error) {
      toast.error('Failed to delete template');
    } else {
      toast.success('Template deleted');
      fetchTemplates();
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto h-full flex flex-col">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-8 shrink-0">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">MoM Templates</h1>
            <p className="text-muted-foreground mt-1 text-sm">Define custom structures for your AI meeting summaries.</p>
          </div>
          <Button className="gap-2" onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4" />
            New Template
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <Card key={i} className="surface-elevated animate-pulse h-[200px]" />
            ))}
          </div>
        ) : templates.length === 0 ? (
          <Card className="surface-elevated flex-1 flex items-center justify-center min-h-[400px]">
            <CardContent className="py-16 flex flex-col items-center justify-center text-center">
              <FileText className="w-12 h-12 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-semibold">No templates found</h3>
              <p className="text-sm text-muted-foreground max-w-sm mt-2 mb-6">
                Create a template to instruct the AI exactly how to format your Minutes of Meeting.
              </p>
              <Button onClick={() => setIsDialogOpen(true)}>Create Template</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map((template) => (
              <Card key={template.id} className="surface-elevated group relative flex flex-col h-[280px]">
                <CardHeader className="pb-3 shrink-0">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base font-semibold line-clamp-1 pr-2">{template.name}</CardTitle>
                      <Badge variant="secondary" className="mt-2 text-[10px] capitalize">
                        {template.category}
                      </Badge>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:text-destructive shrink-0"
                      onClick={() => handleDelete(template.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-hidden relative">
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent z-10 pointer-events-none" />
                  <pre className="text-[10px] text-muted-foreground whitespace-pre-wrap font-mono">
                    {template.structure}
                  </pre>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </motion.div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px] border-border/50">
          <DialogHeader>
            <DialogTitle>Create Custom Template</DialogTitle>
            <DialogDescription>
              Define the exact sections and format you want the AI to generate for your summaries.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Template Name</label>
              <Input 
                placeholder="e.g. Weekly Standup, Client Discovery..." 
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Category</label>
              <select 
                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
              >
                <option value="general">General</option>
                <option value="executive">Executive</option>
                <option value="client">Client facing</option>
                <option value="engineering">Engineering</option>
                <option value="sprint">Sprint</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Template Structure</label>
              <Textarea 
                placeholder="Write exactly how you want the summary formatted. e.g.&#10;&#10;1. Key Decisions&#10;2. Blockers&#10;3. Next Steps" 
                className="min-h-[200px] font-mono text-sm"
                value={formData.structure}
                onChange={e => setFormData({ ...formData, structure: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={isSubmitting}>Cancel</Button>
            <Button onClick={handleCreate} disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Create Template'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
