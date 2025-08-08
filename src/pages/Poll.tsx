import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Vote, Users, ArrowLeft, Share2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface PollData {
  id: string;
  question: string;
  is_open: boolean;
  user_id: string;
  created_at: string;
}

interface PollOption {
  id: string;
  option_text: string;
  option_order: number;
  vote_count: number;
}

const Poll = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [poll, setPoll] = useState<PollData | null>(null);
  const [options, setOptions] = useState<PollOption[]>([]);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [totalVotes, setTotalVotes] = useState(0);

  useEffect(() => {
    if (id) {
      fetchPoll();
      checkIfVoted();
      const cleanup = subscribeToResults();
      
      // Cleanup subscription on unmount
      return cleanup;
    }
  }, [id, user]);

  const fetchPoll = async () => {
    try {
      const { data: pollData, error: pollError } = await supabase
        .from('polls')
        .select('*')
        .eq('id', id)
        .single();

      if (pollError) throw pollError;
      setPoll(pollData);

      // Fetch options with vote counts
      const { data: optionsData, error: optionsError } = await supabase
        .from('poll_options')
        .select(`
          id,
          option_text,
          option_order,
          votes:votes(count)
        `)
        .eq('poll_id', id)
        .order('option_order');

      if (optionsError) throw optionsError;

      const formattedOptions = optionsData.map(option => ({
        ...option,
        vote_count: option.votes?.[0]?.count || 0
      }));

      setOptions(formattedOptions);
      setTotalVotes(formattedOptions.reduce((sum, opt) => sum + opt.vote_count, 0));
    } catch (error: any) {
      toast({
        title: "Error loading poll",
        description: error.message,
        variant: "destructive",
      });
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const checkIfVoted = async () => {
    if (!user || !id) return;

    const { data } = await supabase
      .from('votes')
      .select('id')
      .eq('poll_id', id)
      .eq('user_id', user.id)
      .single();

    setHasVoted(!!data);
  };

  const subscribeToResults = () => {
    const channel = supabase
      .channel(`poll-votes-${id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'votes',
          filter: `poll_id=eq.${id}`
        },
        (payload) => {
          console.log('New vote received:', payload);
          fetchPoll(); // Refresh vote counts
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'votes',
          filter: `poll_id=eq.${id}`
        },
        (payload) => {
          console.log('Vote deleted:', payload);
          fetchPoll(); // Refresh vote counts
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleVote = async () => {
    if (!selectedOption || !poll) return;
    
    setVoting(true);

    try {
      const { error } = await supabase
        .from('votes')
        .insert({
          poll_id: poll.id,
          option_id: selectedOption,
          user_id: user?.id || null,
          visitor_token: user ? null : generateVisitorToken(),
          ip_address: null // Will be set by server if needed
        });

      if (error) throw error;

      setHasVoted(true);
      toast({
        title: "Vote recorded!",
        description: "Thanks for participating in this poll.",
      });
    } catch (error: any) {
      toast({
        title: "Error recording vote",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setVoting(false);
    }
  };

  const generateVisitorToken = () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: "Link copied!",
      description: "Share this poll with others",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Vote className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
          <p>Loading poll...</p>
        </div>
      </div>
    );
  }

  if (!poll) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Poll not found</h1>
          <Button onClick={() => navigate('/')}>Go Home</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-primary/5 p-4">
      <div className="container max-w-2xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate('/')}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <Button variant="outline" onClick={copyShareLink}>
            <Share2 className="mr-2 h-4 w-4" />
            Share
          </Button>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl">{poll.question}</CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant={poll.is_open ? "default" : "secondary"}>
                  {poll.is_open ? "Active" : "Closed"}
                </Badge>
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {!hasVoted && poll.is_open ? (
              <div className="space-y-4">
                <h3 className="font-semibold">Choose your answer:</h3>
                <RadioGroup value={selectedOption} onValueChange={setSelectedOption}>
                  {options.map((option) => (
                    <div key={option.id} className="flex items-center space-x-2">
                      <RadioGroupItem value={option.id} id={option.id} />
                      <Label htmlFor={option.id} className="flex-1 cursor-pointer">
                        {option.option_text}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
                <Button
                  onClick={handleVote}
                  disabled={!selectedOption || voting}
                  className="w-full"
                >
                  {voting ? 'Recording Vote...' : 'Submit Vote'}
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="font-semibold">Results:</h3>
                {options.map((option) => {
                  const percentage = totalVotes > 0 ? Math.round((option.vote_count / totalVotes) * 100) : 0;
                  return (
                    <div key={option.id} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">{option.option_text}</span>
                        <span className="text-sm text-muted-foreground">
                          {option.vote_count} votes ({percentage}%)
                        </span>
                      </div>
                      <Progress value={percentage} className="h-3" />
                    </div>
                  );
                })}
                {hasVoted && (
                  <p className="text-sm text-muted-foreground text-center">
                    Thank you for voting! Results update in real-time.
                  </p>
                )}
                {!poll.is_open && (
                  <p className="text-sm text-muted-foreground text-center">
                    This poll has been closed by the creator.
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Poll;