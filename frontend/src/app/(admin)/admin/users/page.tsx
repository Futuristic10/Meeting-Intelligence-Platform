'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Trash2, Power, ShieldCheck, RefreshCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/auth-store';

interface User {
  id: string;
  email: string;
  is_admin: boolean;
  is_active: boolean;
  created_at: string;
  deleted_at?: string;
}

export default function AdminUsersPage() {
  const [activeUsers, setActiveUsers] = useState<User[]>([]);
  const [deletedUsers, setDeletedUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const { user: currentUser } = useAuthStore();

  const fetchUsers = async () => {
    setIsLoading(true);
    const [activeRes, deletedRes] = await Promise.all([
      api.get<User[]>('/api/admin/users'),
      api.get<User[]>('/api/admin/users/deleted')
    ]);
    
    if (activeRes.data && !activeRes.error) {
      setActiveUsers(activeRes.data);
    }
    if (deletedRes.data && !deletedRes.error) {
      setDeletedUsers(deletedRes.data);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const toggleUserStatus = async (user: User) => {
    if (!confirm(`Are you sure you want to ${user.is_active ? 'disable' : 'enable'} this user?`)) return;
    setActionLoading(user.id);
    
    const { error } = await api.patch(`/api/admin/users/${user.id}/status`, {
      is_active: !user.is_active
    });
    
    if (error) {
      toast.error('Failed to update status');
    } else {
      toast.success(`User ${user.is_active ? 'disabled' : 'enabled'}`);
      fetchUsers();
    }
    setActionLoading(null);
  };

  const deleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to move this user to the Recycle Bin?')) return;
    setActionLoading(userId);
    
    const { error } = await api.delete(`/api/admin/users/${userId}`);
    
    if (error) {
      toast.error('Failed to delete user');
    } else {
      toast.success('User moved to Recycle Bin');
      fetchUsers();
    }
    setActionLoading(null);
  };

  const restoreUser = async (userId: string) => {
    setActionLoading(userId);
    
    const { error } = await api.post(`/api/admin/users/${userId}/restore`);
    
    if (error) {
      toast.error('Failed to restore user');
    } else {
      toast.success('User restored successfully');
      fetchUsers();
    }
    setActionLoading(null);
  };

  const hardDeleteUser = async (userId: string) => {
    if (!confirm('Are you ABSOLUTELY sure? This will permanently delete this user and all their data forever.')) return;
    setActionLoading(userId);
    
    const { error } = await api.delete(`/api/admin/users/${userId}/hard`);
    
    if (error) {
      toast.error('Failed to permanently delete user');
    } else {
      toast.success('User permanently deleted');
      fetchUsers();
    }
    setActionLoading(null);
  };

  const renderUserTable = (usersList: User[], isDeletedView: boolean = false) => (
    <div className="rounded-md border border-border">
      <div className="grid grid-cols-12 gap-4 p-4 border-b border-border bg-muted/30 text-sm font-medium text-muted-foreground">
        <div className="col-span-4">Email</div>
        <div className="col-span-3">{isDeletedView ? 'Deleted At' : 'Joined'}</div>
        <div className="col-span-2">Role</div>
        <div className="col-span-2">Status</div>
        <div className="col-span-1 text-right">Actions</div>
      </div>
      
      <div className="divide-y divide-border">
        {isLoading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : usersList.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            {isDeletedView ? 'No users in recycle bin.' : 'No active users found.'}
          </div>
        ) : (
          usersList.map(user => {
            const isCurrentUser = currentUser?.id === user.id;
            
            return (
              <div key={user.id} className="grid grid-cols-12 gap-4 p-4 items-center text-sm hover:bg-muted/10 transition-colors">
                <div className="col-span-4 font-medium truncate">
                  {user.email} {isCurrentUser && <span className="text-xs text-primary ml-2">(You)</span>}
                </div>
                <div className="col-span-3 text-muted-foreground">
                  {new Date(isDeletedView && user.deleted_at ? user.deleted_at : user.created_at).toLocaleDateString()}
                </div>
                <div className="col-span-2">
                  {user.is_admin ? (
                    <span className="flex items-center gap-1 text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full w-fit">
                      <ShieldCheck className="w-3 h-3" /> Admin
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full w-fit">
                      User
                    </span>
                  )}
                </div>
                <div className="col-span-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full w-fit ${isDeletedView ? 'bg-destructive/10 text-destructive' : user.is_active ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                    {isDeletedView ? 'Deleted' : user.is_active ? 'Active' : 'Disabled'}
                  </span>
                </div>
                <div className="col-span-1 flex items-center justify-end gap-2">
                  {isDeletedView ? (
                    <>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-green-500 hover:text-green-600 hover:bg-green-500/10"
                        onClick={() => restoreUser(user.id)}
                        disabled={actionLoading === user.id}
                        title="Restore User"
                      >
                        {actionLoading === user.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCcw className="w-4 h-4" />}
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                        onClick={() => hardDeleteUser(user.id)}
                        disabled={actionLoading === user.id}
                        title="Permanently Delete User"
                      >
                        {actionLoading === user.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </Button>
                    </>
                  ) : (
                    <>
                      {!isCurrentUser && (
                        <>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className={`h-8 w-8 ${user.is_active ? 'text-amber-500 hover:text-amber-600 hover:bg-amber-500/10' : 'text-green-500 hover:text-green-600 hover:bg-green-500/10'}`}
                            onClick={() => toggleUserStatus(user)}
                            disabled={actionLoading === user.id}
                            title={user.is_active ? "Disable User" : "Enable User"}
                          >
                            {actionLoading === user.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Power className="w-4 h-4" />}
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                            onClick={() => deleteUser(user.id)}
                            disabled={actionLoading === user.id}
                            title="Delete User"
                          >
                            {actionLoading === user.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">User Management</h2>
        <Button onClick={fetchUsers} variant="outline" size="sm">Refresh</Button>
      </div>

      <Tabs defaultValue="active" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="active">Active Users ({activeUsers.length})</TabsTrigger>
          <TabsTrigger value="deleted">Recycle Bin ({deletedUsers.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="active">
          <Card>
            {renderUserTable(activeUsers, false)}
          </Card>
        </TabsContent>
        <TabsContent value="deleted">
          <Card>
            {renderUserTable(deletedUsers, true)}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
