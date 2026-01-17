import { createClient } from '@supabase/supabase-js';

// Enhanced validation and logging
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Create mock client if configuration is missing
const hasValidConfig = supabaseUrl && supabaseAnonKey;

if (!hasValidConfig) {
  console.warn('Missing Supabase configuration. Using demo mode with limited functionality.', {
    hasUrl: !!supabaseUrl,
    hasKey: !!supabaseAnonKey,
    environment: import.meta.env.MODE
  });
}

// Create Supabase client or mock client based on configuration
let supabaseClient;
if (hasValidConfig) {
  // Validate URL format and protocol
  try {
    const url = new URL(supabaseUrl);
    if (!url.protocol.startsWith('http')) {
      throw new Error('Supabase URL must start with http:// or https://');
    }
  } catch (error) {
    console.error('Supabase URL validation failed:', error);
    throw new Error(`Invalid Supabase URL format: ${(error as Error).message}`);
  }

  // Create Supabase client with retries and timeout
  supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
      storage: window.localStorage,
      storageKey: 'toolva-auth-token'
    },
    global: {
      headers: {
        'X-Client-Info': 'toolva-web'
      }
    },
    realtime: {
      params: {
        eventsPerSecond: 2
      }
    }
  });
} else {
  // Create mock client
  supabaseClient = {
    from: (table: string) => {
      return {
        select: (columns?: string) => {
          return {
            eq: (column: string, value: any) => ({
              select: () => Promise.resolve({ data: [], error: null }),
              limit: (limit: number) => Promise.resolve({ data: [], error: null })
            }),
            limit: (limit: number) => Promise.resolve({ data: [], error: null }),
            single: () => Promise.resolve({ data: null, error: null })
          };
        },
        insert: (data: any) => Promise.resolve({ data: [], error: null }),
        update: (data: any) => ({
          eq: (column: string, value: any) => Promise.resolve({ data: [], error: null })
        }),
        delete: () => ({
          eq: (column: string, value: any) => Promise.resolve({ data: [], error: null })
        })
      };
    },
    auth: {
      getSession: () => Promise.resolve({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: () => {} } },
        error: null
      }),
      signInWithPassword: () => Promise.resolve({ data: { user: null }, error: null }),
      signUp: () => Promise.resolve({ data: { user: null }, error: null }),
      signOut: () => Promise.resolve({ error: null }),
      signInWithOAuth: () => Promise.resolve({ error: new Error('Demo mode: OAuth not available') }),
      resetPasswordForEmail: () => Promise.resolve({ error: null }),
      verifyOtp: () => Promise.resolve({ error: null }),
      updateUser: () => Promise.resolve({ error: null }),
      getUser: () => Promise.resolve({ data: { user: null }, error: null })
    }
  };
}

export const supabase = supabaseClient;

// Test the connection and provide detailed error information
if (hasValidConfig) {
  supabase.auth.getSession()
    .then(response => {
      console.log('Supabase connection established successfully', {
        hasSession: !!response.data.session,
        environment: import.meta.env.MODE
      });
    })
    .catch(error => {
      console.error('Supabase connection error details:', {
        message: (error as Error).message,
        status: (error as any)?.status,
        statusText: (error as any)?.statusText,
        url: supabaseUrl,
        environment: import.meta.env.MODE
      });
    });
}

// Add connection health check
export const checkSupabaseConnection = async () => {
  if (!hasValidConfig) {
    return false; // Connection not available in demo mode
  }
  
  try {
    const { error } = await supabase.from('tools').select('count').limit(1);
    return !error;
  } catch (error) {
    console.error('Supabase health check failed:', error);
    return false;
  }
};