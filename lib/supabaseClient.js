import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ugoellxxoziisgnsurul.supabase.co'
const supabaseKey = 'sb_publishable_pZVC9sa99Off_c40L-TMUQ_G_tpJYqX'
export const supabase = createClient(supabaseUrl, supabaseKey)