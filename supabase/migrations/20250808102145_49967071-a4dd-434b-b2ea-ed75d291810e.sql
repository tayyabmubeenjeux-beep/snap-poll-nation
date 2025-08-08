-- Enable realtime for poll_options table
ALTER TABLE public.poll_options REPLICA IDENTITY FULL;

-- Add poll_options to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.poll_options;