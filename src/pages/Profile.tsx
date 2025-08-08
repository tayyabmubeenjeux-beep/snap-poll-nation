import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Edit, Trash2, Settings, Crown } from 'lucide-react';

interface UserProfile {
  id: string;
  display_name: string | null;
  username: string | null;
}

interface UserPoll {
  id: string;
  question: string;
  is_open: boolean;
  created_at: string;
  vote_count: number;
}

const Profile = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [polls, setPolls] = useState<UserPoll[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchProfile();
    fetchUserPolls();
  }, [user, navigate]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user?.id)
        .single();
      
      if (error && error.code !== 'PGRST116') {
        throw error;
      }
      
      if (data) {
        setProfile(data);
        setDisplayName(data.display_name || '');
        setUsername(data.username || '');
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const fetchUserPolls = async () => {
    try {
      const { data: pollsData, error } = await supabase
        .from('polls')
        .select(`
          id,
          question,
          is_open,
          created_at,
          votes:votes(count)
        `)
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const pollsWithVoteCounts = pollsData?.map(poll => ({
        ...poll,
        vote_count: poll.votes?.[0]?.count || 0
      })) || [];

      setPolls(pollsWithVoteCounts);
    } catch (error) {
      console.error('Error fetching polls:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          user_id: user?.id,
          display_name: displayName,
          username: username
        });

      if (error) throw error;

      setProfile(prev => prev ? {
        ...prev,
        display_name: displayName,
        username: username
      } : null);

      setEditing(false);
      toast({
        title: "Profile updated",
        description: "Your profile has been successfully updated.",
      });
    } catch (error) {
      console.error('Error saving profile:', error);
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDeletePoll = async (pollId: string) => {
    try {
      const { error } = await supabase
        .from('polls')
        .delete()
        .eq('id', pollId);

      if (error) throw error;

      setPolls(prev => prev.filter(poll => poll.id !== pollId));
      toast({
        title: "Poll deleted",
        description: "The poll has been deleted successfully.",
      });
    } catch (error) {
      console.error('Error deleting poll:', error);
      toast({
        title: "Error",
        description: "Failed to delete poll. Please try again.",
        variant: "destructive",
      });
    }
  };

  const getUserInitials = () => {
    const name = profile?.display_name || user?.email || 'U';
    return name.charAt(0).toUpperCase();
  };

  if (loading) {
    return (
      <div className="min-h-screen sparkle-bg bg-background flex items-center justify-center">
        <div className="animate-pulse text-primary">
          <Crown className="h-8 w-8 animate-bounce" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen sparkle-bg bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/')}
            className="text-foreground hover:text-primary"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Button>
          
          <Button
            variant="outline"
            onClick={() => signOut()}
            className="border-primary/20 hover:border-primary"
          >
            Sign Out
          </Button>
        </div>

        <div className="max-w-4xl mx-auto">
          {/* Profile Section */}
          <Card className="mb-8 bg-card/50 backdrop-blur border-primary/20">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16 border-2 border-primary/30">
                    <AvatarImage src="" />
                    <AvatarFallback className="bg-primary/20 text-primary text-xl font-bold">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-2xl flex items-center gap-2">
                      <Crown className="h-6 w-6 text-primary" />
                      {profile?.display_name || 'User Profile'}
                    </CardTitle>
                    <p className="text-muted-foreground">@{profile?.username || 'username'}</p>
                  </div>
                </div>
                
                <Button
                  variant="outline"
                  onClick={() => setEditing(!editing)}
                  className="border-primary/20 hover:border-primary"
                >
                  <Settings className="mr-2 h-4 w-4" />
                  {editing ? 'Cancel' : 'Edit Profile'}
                </Button>
              </div>
            </CardHeader>
            
            {editing && (
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="displayName">Display Name</Label>
                  <Input
                    id="displayName"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your display name"
                    className="bg-background/50 border-primary/20 focus:border-primary"
                  />
                </div>
                
                <div>
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your username"
                    className="bg-background/50 border-primary/20 focus:border-primary"
                  />
                </div>
                
                <Button onClick={handleSaveProfile} className="w-full">
                  Save Changes
                </Button>
              </CardContent>
            )}
          </Card>

          {/* Polls Section */}
          <Card className="bg-card/50 backdrop-blur border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Your Polls ({polls.length})</span>
                <Button
                  onClick={() => navigate('/create-poll')}
                  size="sm"
                >
                  Create New Poll
                </Button>
              </CardTitle>
            </CardHeader>
            
            <CardContent>
              {polls.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">You haven't created any polls yet.</p>
                  <Button onClick={() => navigate('/create-poll')}>
                    Create Your First Poll
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {polls.map((poll) => (
                    <div
                      key={poll.id}
                      className="flex items-center justify-between p-4 rounded-lg bg-background/30 border border-primary/10 hover:border-primary/30 transition-colors"
                    >
                      <div className="flex-1">
                        <h3 className="font-medium text-foreground">{poll.question}</h3>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                          <span className={poll.is_open ? 'text-success' : 'text-destructive'}>
                            {poll.is_open ? 'Active' : 'Closed'}
                          </span>
                          <span>{poll.vote_count} votes</span>
                          <span>{new Date(poll.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/poll/${poll.id}`)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeletePoll(poll.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Profile;