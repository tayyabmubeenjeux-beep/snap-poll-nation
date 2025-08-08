-- Enable realtime for votes table
ALTER TABLE public.votes REPLICA IDENTITY FULL;

-- Add votes to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.votes;