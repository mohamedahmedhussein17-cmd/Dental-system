import { createClient } from '@supabase/supabase-js'

// Replace these with your actual Supabase credentials
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key'
const isConfigured = supabaseUrl !== 'https://your-project.supabase.co' && supabaseAnonKey !== 'your-anon-key'

export const supabase = isConfigured 
    ? createClient(supabaseUrl, supabaseAnonKey)
    : { 
        from: () => ({ 
            select: () => ({ eq: () => ({ order: () => Promise.resolve({ data: [], error: null }) }), single: () => Promise.resolve({ data: null, error: null }) }),
            insert: () => Promise.resolve({ error: new Error('Supabase not configured') }),
            update: () => ({ eq: () => Promise.resolve({ error: new Error('Supabase not configured') }) })
        }),
        auth: {
            getSession: () => Promise.resolve({ data: { session: null } }),
            signInWithPassword: () => Promise.reject(new Error('Supabase not configured')),
            signOut: () => Promise.resolve()
        },
        isMock: true
    }
