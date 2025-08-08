import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Plus, Trash2, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface PollData {
  id: string;
  question: string;
  is_open: boolean;
  user_id: string;
}

interface PollOption {
  id: string;
  option_text: string;
  option_order: number;
}

const EditPoll = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [poll, setPoll] = useState<PollData | null>(null);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState<PollOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate("/auth");
      return;
    }
    fetchPollData();
  }, [id, user]);

  const fetchPollData = async () => {
    try {
      // Fetch poll data
      const { data: pollData, error: pollError } = await supabase
        .from("polls")
        .select("*")
        .eq("id", id)
        .single();

      if (pollError || !pollData) {
        toast.error("Poll not found");
        navigate("/dashboard");
        return;
      }

      // Check if user owns this poll
      if (pollData.user_id !== user?.id) {
        toast.error("You don't have permission to edit this poll");
        navigate("/dashboard");
        return;
      }

      setPoll(pollData);
      setQuestion(pollData.question);

      // Fetch poll options
      const { data: optionsData, error: optionsError } = await supabase
        .from("poll_options")
        .select("*")
        .eq("poll_id", id)
        .order("option_order");

      if (optionsError) {
        toast.error("Failed to load poll options");
      } else {
        setOptions(optionsData || []);
      }
    } catch (error) {
      toast.error("Failed to load poll data");
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const addOption = () => {
    const newOption: PollOption = {
      id: `temp-${Date.now()}`,
      option_text: "",
      option_order: options.length + 1,
    };
    setOptions([...options, newOption]);
  };

  const removeOption = (index: number) => {
    if (options.length <= 2) {
      toast.error("A poll must have at least 2 options");
      return;
    }
    const newOptions = options.filter((_, i) => i !== index);
    setOptions(newOptions.map((option, i) => ({ ...option, option_order: i + 1 })));
  };

  const updateOption = (index: number, text: string) => {
    const newOptions = [...options];
    newOptions[index] = { ...newOptions[index], option_text: text };
    setOptions(newOptions);
  };

  const handleSave = async () => {
    if (!question.trim()) {
      toast.error("Please enter a poll question");
      return;
    }

    const validOptions = options.filter(option => option.option_text.trim());
    if (validOptions.length < 2) {
      toast.error("Please provide at least 2 valid options");
      return;
    }

    setSaving(true);

    try {
      // Update poll question
      const { error: pollError } = await supabase
        .from("polls")
        .update({ question: question.trim() })
        .eq("id", id);

      if (pollError) throw pollError;

      // Delete existing options
      const { error: deleteError } = await supabase
        .from("poll_options")
        .delete()
        .eq("poll_id", id);

      if (deleteError) throw deleteError;

      // Insert updated options
      const optionsToInsert = validOptions.map((option, index) => ({
        poll_id: id,
        option_text: option.option_text.trim(),
        option_order: index + 1,
      }));

      const { error: insertError } = await supabase
        .from("poll_options")
        .insert(optionsToInsert);

      if (insertError) throw insertError;

      toast.success("Poll updated successfully!");
      navigate(`/poll/${id}`);
    } catch (error) {
      console.error("Error updating poll:", error);
      toast.error("Failed to update poll");
    } finally {
      setSaving(false);
    }
  };

  const isValid = question.trim() && options.filter(option => option.option_text.trim()).length >= 2;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading poll...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate(`/poll/${id}`)}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Poll
          </Button>
          
          <Card>
            <CardHeader>
              <CardTitle>Edit Poll</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="question">Poll Question</Label>
                <Input
                  id="question"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Enter your poll question..."
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Answer Options</Label>
                <div className="space-y-3 mt-2">
                  {options.map((option, index) => (
                    <div key={option.id} className="flex gap-2">
                      <Input
                        value={option.option_text}
                        onChange={(e) => updateOption(index, e.target.value)}
                        placeholder={`Option ${index + 1}`}
                        className="flex-1"
                      />
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => removeOption(index)}
                        disabled={options.length <= 2}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
                
                <Button
                  variant="outline"
                  onClick={addOption}
                  className="mt-3 w-full"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Option
                </Button>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handleSave}
                  disabled={!isValid || saving}
                  className="flex-1"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate(`/poll/${id}`)}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default EditPoll;