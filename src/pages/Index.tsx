import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Crown, Sparkles, Users, TrendingUp, LogIn, UserPlus } from 'lucide-react';

const Index = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<{ display_name: string | null } | null>(null);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    try {
      const { data } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('user_id', user?.id)
        .single();
      
      if (data) {
        setProfile(data);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const getUserInitials = () => {
    const name = profile?.display_name || user?.email || 'U';
    return name.charAt(0).toUpperCase();
  };

  return (
    <div className="min-h-screen sparkle-bg bg-gradient-to-br from-primary/10 via-background to-primary/5">
      {/* Header */}
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Crown className="h-10 w-10 text-primary drop-shadow-lg" />
              <Sparkles className="h-4 w-4 text-primary-glow absolute -top-1 -right-1 animate-pulse" />
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
              Poll Crown
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-3">
                <Button 
                  onClick={() => navigate('/dashboard')}
                  className="bg-primary hover:bg-primary-dark"
                >
                  Dashboard
                </Button>
                
                <div 
                  onClick={() => navigate('/profile')}
                  className="cursor-pointer flex items-center gap-2 p-2 rounded-full hover:bg-primary/10 transition-colors"
                >
                  <Avatar className="h-10 w-10 border-2 border-primary/30 hover:border-primary transition-colors">
                    <AvatarImage src="" />
                    <AvatarFallback className="bg-primary/20 text-primary font-bold">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium text-foreground hidden sm:block">
                    {profile?.display_name || 'Profile'}
                  </span>
                </div>
              </div>
            ) : (
              <>
                <Button variant="ghost" onClick={() => navigate('/auth')}>
                  <LogIn className="mr-2 h-4 w-4" />
                  Sign In
                </Button>
                <Button onClick={() => navigate('/auth')}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="container mx-auto px-4 py-20">
        <div className="text-center max-w-4xl mx-auto">
          <Badge variant="secondary" className="mb-6">
            ⚡ Instant Polling Platform
          </Badge>
          
          <h2 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary via-primary-glow to-primary-dark bg-clip-text text-transparent leading-tight [-webkit-background-clip:text] [background-clip:text]">
            Create & Share
            <br />
            Royal Polls
          </h2>
          
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Get instant feedback from your audience with beautiful, responsive polls. 
            Create, share, and watch results update in real-time.
          </p>

          <div className="flex items-center justify-center gap-4 mb-12">
            {user ? (
              <div className="flex gap-4">
                <Button size="lg" onClick={() => navigate('/create-poll')}>
                  <Crown className="mr-2 h-5 w-5" />
                  Create Your First Poll
                </Button>
                <Button variant="outline" size="lg" onClick={() => navigate('/dashboard')}>
                  View Dashboard
                </Button>
              </div>
            ) : (
              <div className="flex gap-4">
                <Button size="lg" onClick={() => navigate('/auth')}>
                  <UserPlus className="mr-2 h-5 w-5" />
                  Get Started Free
                </Button>
                <Button variant="outline" size="lg" onClick={() => navigate('/auth')}>
                  Sign In
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <Card className="text-center bg-card/50 backdrop-blur border-primary/20">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Lightning Fast</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Create polls in seconds and share instantly. No complex setup required.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center bg-card/50 backdrop-blur border-primary/20">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Real-time Results</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Watch votes come in live with beautiful charts and instant updates.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center bg-card/50 backdrop-blur border-primary/20">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/20 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Easy Sharing</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Share your polls with a simple link. Anyone can vote, no signup required.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Index;
