import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { Vote, Zap, Users, TrendingUp, LogIn, UserPlus } from 'lucide-react';

const Index = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/20 via-background to-primary/10">
      {/* Header */}
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Vote className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold">Poll n Roll</h1>
          </div>
          
          <div className="flex items-center gap-4">
            {user ? (
              <Button onClick={() => navigate('/dashboard')}>
                Dashboard
              </Button>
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
          
          <h2 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
            Create & Share
            <br />
            Instant Polls
          </h2>
          
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Get instant feedback from your audience with beautiful, responsive polls. 
            Create, share, and watch results update in real-time.
          </p>

          <div className="flex items-center justify-center gap-4 mb-12">
            {user ? (
              <div className="flex gap-4">
                <Button size="lg" onClick={() => navigate('/create-poll')}>
                  <Vote className="mr-2 h-5 w-5" />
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
          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Zap className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Lightning Fast</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Create polls in seconds and share instantly. No complex setup required.
              </p>
            </CardContent>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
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

          <Card className="text-center">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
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
