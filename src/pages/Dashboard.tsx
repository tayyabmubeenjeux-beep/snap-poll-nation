import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Plus, Vote, Users, Eye, Settings, LogOut, ArrowLeft } from 'lucide-react';

interface UserPoll {
  id: string;
  question: string;
  is_open: boolean;
  created_at: string;
  vote_count: number;
}

const Dashboard = () => {
  const [polls, setPolls] = useState<UserPoll[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  // Load the user's polls when they first visit the dashboard
  useEffect(() => {
    if (user) {
      fetchUserPolls();
    }
  }, [user]);

  const fetchUserPolls = async () => {
    if (!user) return;

    try {
      // Get all polls created by this user, along with their vote counts
      // We order by newest first so users see their latest polls at the top
      const { data, error } = await supabase
        .from('polls')
        .select(`
          id,
          question,
          is_open,
          created_at,
          votes:votes(count)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedPolls = data.map(poll => ({
        ...poll,
        vote_count: poll.votes?.[0]?.count || 0
      }));

      setPolls(formattedPolls);
    } catch (error: any) {
      toast({
        title: "Error loading polls",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const togglePollStatus = async (pollId: string, isOpen: boolean) => {
    try {
      const { error } = await supabase
        .from('polls')
        .update({ is_open: !isOpen })
        .eq('id', pollId);

      if (error) throw error;

      setPolls(polls.map(poll => 
        poll.id === pollId ? { ...poll, is_open: !isOpen } : poll
      ));

      toast({
        title: `Poll ${!isOpen ? 'opened' : 'closed'}`,
        description: `Your poll is now ${!isOpen ? 'accepting' : 'no longer accepting'} votes.`,
      });
    } catch (error: any) {
      toast({
        title: "Error updating poll",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Vote className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
          <p>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-primary/5">
      <div className="container mx-auto p-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => navigate('/')}
              className="text-foreground hover:text-primary"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Button>
            <div>
              <h1 className="text-3xl font-bold">My Dashboard</h1>
              <p className="text-muted-foreground">
                Welcome back! Manage your polls and view results.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button onClick={() => navigate('/create-poll')}>
              <Plus className="mr-2 h-4 w-4" />
              Create Poll
            </Button>
            <Button variant="outline" onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Polls</CardTitle>
              <Vote className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{polls.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Polls</CardTitle>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {polls.filter(poll => poll.is_open).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Votes</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {polls.reduce((sum, poll) => sum + poll.vote_count, 0)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Polls List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Your Polls</h2>
          
          {polls.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <Vote className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No polls yet</h3>
                <p className="text-muted-foreground mb-4">
                  Create your first poll to get started!
                </p>
                <Button onClick={() => navigate('/create-poll')}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Poll
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {polls.map((poll) => (
                <Card key={poll.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-lg">{poll.question}</h3>
                          <Badge variant={poll.is_open ? "default" : "secondary"}>
                            {poll.is_open ? "Active" : "Closed"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            {poll.vote_count} {poll.vote_count === 1 ? 'vote' : 'votes'}
                          </div>
                          <span>
                            Created {new Date(poll.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4">
                        <div className="flex items-center space-x-2">
                          <Switch
                            id={`toggle-${poll.id}`}
                            checked={poll.is_open}
                            onCheckedChange={() => togglePollStatus(poll.id, poll.is_open)}
                          />
                          <Label htmlFor={`toggle-${poll.id}`} className="text-sm">
                            {poll.is_open ? 'Open' : 'Closed'}
                          </Label>
                        </div>
                        
                        <Link to={`/poll/${poll.id}`}>
                          <Button variant="outline" size="sm">
                            <Eye className="mr-2 h-4 w-4" />
                            View
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;