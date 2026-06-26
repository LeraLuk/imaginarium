import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://uhujauphpvazknwavere.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVodWphdXBocHZhemtud2F2ZXJlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0OTYyNTgsImV4cCI6MjA5ODA3MjI1OH0.Cejs3oZEXiWnXWbCNXnIEmZNlXBcIFz_DZ0GqchwPj4';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export type Player = {
  id: string;
  name: string;
  songs: string[];
  is_host: boolean;
  created_at: string;
};

export type Song = {
  id: string;
  title: string;
  yandex_url: string;
  description: string;
  sender_id: string;
  order_index: number;
  created_at: string;
};

export type Vote = {
  id: string;
  song_id: string;
  voter_id: string;
  suspect_id: string;
  created_at: string;
};

export type GameState = {
  id: number;
  status: 'registration' | 'voting' | 'finished';
  next_game_date: string;
  current_song_index: number;
  host_id: string | null;
};