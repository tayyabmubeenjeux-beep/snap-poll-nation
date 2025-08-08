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

// Shape of a poll record from our database
interface PollData {
  id: string;
  question: string;
  is_open: boolean; // Whether people can still vote on this poll
  user_id: string; // Who created this poll
  created_at: string;
}

// Shape of each answer option in a poll, with vote tallies
interface PollOption {
  id: string;
  option_text: string; // The actual answer text
  option_order: number; // Display order (1, 2, 3, etc.)
  vote_count: number; // How many people picked this option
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
      // First, let's grab the basic poll information
      const { data: pollData, error: pollError } = await supabase
        .from('polls')
        .select('*')
        .eq('id', id)
        .single();

      if (pollError) throw pollError;
      setPoll(pollData);

      // Now get all the answer options for this poll
      const { data: optionsData, error: optionsError } = await supabase
        .from('poll_options')
        .select('id, option_text, option_order')
        .eq('poll_id', id)
        .order('option_order');

      if (optionsError) throw optionsError;

      // Here's where we count votes for each option
      // We need to do this separately because Supabase's nested counting can be tricky
      const formattedOptions = await Promise.all(
        optionsData.map(async (option) => {
          const { count, error: countError } = await supabase
            .from('votes')
            .select('*', { count: 'exact', head: true })
            .eq('option_id', option.id);

          if (countError) throw countError;

          return {
            ...option,
            vote_count: count || 0 // Default to 0 if no votes yet
          };
        })
      );

      setOptions(formattedOptions);
      // Calculate total votes across all options
      setTotalVotes(formattedOptions.reduce((sum, opt) => sum + opt.vote_count, 0));
    } catch (error: any) {
      // If something goes wrong, show a friendly error and head back home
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
    if (!id) return;

    let hasUserVoted = false;

    if (user) {
      // For logged-in users, we can just check their user ID
      const { data } = await supabase
        .from('votes')
        .select('id')
        .eq('poll_id', id)
        .eq('user_id', user.id)
        .single();

      hasUserVoted = !!data;
    } else {
      // For anonymous users, we use a browser-specific token to prevent multiple votes
      // This isn't perfect (they could clear localStorage), but it's a reasonable approach
      const storedToken = getStoredVisitorToken();
      if (storedToken) {
        const { data } = await supabase
          .from('votes')
          .select('id')
          .eq('poll_id', id)
          .eq('visitor_token', storedToken)
          .single();

        hasUserVoted = !!data;
      }
    }

    setHasVoted(hasUserVoted);
  };

  const subscribeToResults = () => {
    // This is the magic that makes results update in real-time!
    // We listen for any new votes or deleted votes on this specific poll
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
          fetchPoll(); // Refresh the vote counts to show the latest results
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
          fetchPoll(); // Update counts if someone's vote gets removed
        }
      )
      .subscribe();

    // Return cleanup function to avoid memory leaks
    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleVote = async () => {
    if (!selectedOption || !poll) return;
    
    setVoting(true);

    try {
      let visitorToken = null;
      
      if (!user) {
        // For folks who aren't logged in, we need to track them somehow
        // We use a random token stored in their browser
        visitorToken = getStoredVisitorToken();
        if (!visitorToken) {
          visitorToken = generateVisitorToken();
          storeVisitorToken(visitorToken);
        }
      }

      // Record the vote in our database
      const { error } = await supabase
        .from('votes')
        .insert({
          poll_id: poll.id,
          option_id: selectedOption,
          user_id: user?.id || null, // null for anonymous users
          visitor_token: visitorToken, // null for logged-in users
          ip_address: null // Could be used for additional fraud prevention
        });

      if (error) throw error;

      // Update the UI to show they've voted
      setHasVoted(true);
      toast({
        title: "Vote recorded!",
        description: "Thanks for participating in this poll.",
      });
    } catch (error: any) {
      // Something went wrong - let the user know
      toast({
        title: "Error recording vote",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setVoting(false);
    }
  };

  // Generate a random token to identify anonymous users
  // This isn't cryptographically secure, but it's fine for preventing casual duplicate votes
  const generateVisitorToken = () => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  };

  // Get the visitor token we stored for this specific poll
  const getStoredVisitorToken = () => {
    return localStorage.getItem(`visitor_token_${id}`);
  };

  // Save the visitor token so we can remember this browser voted on this poll
  const storeVisitorToken = (token: string) => {
    localStorage.setItem(`visitor_token_${id}`, token);
  };

  // Quick way to share the poll - just copy the current URL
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