# AI Fiesta

A modern AI model comparison platform that allows users to compare responses from multiple AI models side by side.

## Features

- **Multi-Model Comparison**: Compare responses from DeepSeek V3.1 and Llama 3.1 8B Instruct
- **Authentication**: Email and password signup/login with Supabase
- **Chat History**: Persistent storage of all conversations
- **Modern UI**: Dark, minimal design with responsive layout
- **Copy & Mark Best**: Easy response management

## Setup

### 1. Environment Variables

Create a `.env.local` file in the project root:

```bash
# OpenRouter API Key
OPENROUTER_API_KEY=your_openrouter_api_key_here

# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# Optional: Site metadata for OpenRouter rankings
APP_SITE_URL=https://your-site.example
APP_SITE_NAME=AI Fiesta
```

### 2. Supabase Setup

1. Create a new project in Supabase
2. Enable Email authentication in Authentication > Settings
3. Create the `chat_history` table with the following SQL:

```sql
CREATE TABLE chat_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  models TEXT[] NOT NULL,
  results JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE chat_history ENABLE ROW LEVEL SECURITY;

-- Create policy for users to access their own data
CREATE POLICY "Users can view own chat history" ON chat_history
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own chat history" ON chat_history
  FOR INSERT WITH CHECK (auth.uid() = user_id);
```

### 3. Install and Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Usage

1. **Sign Up/Login**: Create an account or sign in with email and password
2. **Select Models**: Choose which AI models to compare (DeepSeek V3.1, Llama 3.1 8B Instruct)
3. **Ask Questions**: Type your prompt in the search bar and press Enter
4. **Compare Responses**: View side-by-side responses from selected models
5. **Manage Results**: Copy responses or mark the best one
6. **View History**: Access your chat history from the History page

## API Endpoints

- `POST /api/compare` - Compare responses from multiple AI models
  - Requires authentication
  - Stores results in database
  - Returns responses from OpenRouter

## Tech Stack

- **Frontend**: Next.js 14, React, TypeScript
- **Styling**: Tailwind CSS
- **Authentication**: Supabase Auth
- **Database**: Supabase PostgreSQL
- **AI Models**: OpenRouter API (DeepSeek, Llama)
- **Deployment**: Vercel (recommended)

## Project Structure

```
app/
├── api/compare/route.ts    # API endpoint for model comparison
├── auth/page.tsx          # Authentication page
├── history/page.tsx       # Chat history page
├── layout.tsx             # Root layout with AuthProvider
└── page.tsx               # Main comparison interface
components/
└── AuthProvider.tsx       # Authentication context
lib/
└── supabase.ts           # Supabase client configuration
```
# aifiesta
