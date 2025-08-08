import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Plus, Trash2, ArrowLeft } from 'lucide-react';

const CreatePoll = () => {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  // Let users add more answer options (polls can have as many as they want)
  const addOption = () => {
    setOptions([...options, '']);
  };

  // Remove an option, but we need at least 2 choices for a poll to make sense
  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  // Update the text for a specific option when the user types
  const updateOption = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return; // Only logged-in users can create polls

    setLoading(true);
    
    try {
      // First, create the main poll record
      const { data: poll, error: pollError } = await supabase
        .from('polls')
        .insert({
          question,
          user_id: user.id,
          is_open: true // New polls start open for voting
        })
        .select()
        .single();

      if (pollError) throw pollError;

      // Now create all the answer options for this poll
      // We filter out any empty options and add them with proper ordering
      const optionsData = options
        .filter(option => option.trim() !== '') // Skip empty options
        .map((option, index) => ({
          poll_id: poll.id,
          option_text: option,
          option_order: index + 1 // Start ordering from 1, not 0
        }));

      const { error: optionsError } = await supabase
        .from('poll_options')
        .insert(optionsData);

      if (optionsError) throw optionsError;

      // Success! Let the user know and take them to their new poll
      toast({
        title: "Poll created successfully!",
        description: "Your poll is now live and ready for votes.",
      });

      navigate(`/poll/${poll.id}`);
    } catch (error: any) {
      // Something went wrong - show them what happened
      toast({
        title: "Error creating poll",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // A poll is valid if it has a question and at least 2 non-empty options
  const isValid = question.trim() !== '' && options.filter(opt => opt.trim() !== '').length >= 2;

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-primary/5 p-4">
      <div className="container max-w-2xl mx-auto">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
          <h1 className="text-3xl font-bold">Create New Poll</h1>
          <p className="text-muted-foreground">Create an instant poll and share it with the world</p>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Poll Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="question">Poll Question</Label>
                <Input
                  id="question"
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="What's your question?"
                  required
                  className="text-lg"
                />
              </div>

              <div className="space-y-4">
                <Label>Answer Options</Label>
                {options.map((option, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      type="text"
                      value={option}
                      onChange={(e) => updateOption(index, e.target.value)}
                      placeholder={`Option ${index + 1}`}
                      required
                    />
                    {options.length > 2 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => removeOption(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
                
                <Button
                  type="button"
                  variant="outline"
                  onClick={addOption}
                  className="w-full"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Option
                </Button>
              </div>

              <div className="flex gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/dashboard')}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!isValid || loading}
                  className="flex-1"
                >
                  {loading ? 'Creating...' : 'Create Poll'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CreatePoll;