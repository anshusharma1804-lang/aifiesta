import { NextRequest } from "next/server";
import OpenAI from "openai";
import { supabase } from "@/lib/supabase";

type CompareRequestBody = {
  prompt: string;
  models: string[];
};

type ModelResponse = {
  model: string;
  output: string;
  error?: string;
};

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

export async function POST(req: NextRequest) {
  try {
    // Get user session
    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid authorization header" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.substring(7);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Missing OPENROUTER_API_KEY in environment" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const body = (await req.json()) as CompareRequestBody;
    const { prompt, models } = body || {};

    if (!prompt || !Array.isArray(models) || models.length === 0) {
      return new Response(
        JSON.stringify({ error: "Invalid request: prompt and models are required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const client = new OpenAI({
      apiKey,
      baseURL: OPENROUTER_BASE_URL,
      defaultHeaders: {
        "HTTP-Referer": process.env.APP_SITE_URL || "http://localhost:3000",
        "X-Title": process.env.APP_SITE_NAME || "AI Fiesta",
      },
    });

    const results = await Promise.all(
      models.map(async (model): Promise<ModelResponse> => {
        try {
          const completion = await client.chat.completions.create({
            model,
            messages: [
              {
                role: "user",
                content: prompt,
              },
            ],
          });
          const output = completion?.choices?.[0]?.message?.content ?? "";
          return { model, output };
        } catch (e: unknown) {
          const errorMessage = e instanceof Error ? e.message : String(e);
          return { model, output: "", error: errorMessage };
        }
      })
    );

    // Store chat history in database
    try {
      console.log('Attempting to save chat history for user:', user.id);
      console.log('Prompt:', prompt);
      console.log('Models:', models);
      console.log('Results:', results);
      
      const { data, error: dbError } = await supabase
        .from('chat_history')
        .insert({
          user_id: user.id,
          prompt,
          models: models,
          results: results,
          created_at: new Date().toISOString()
        })
        .select();

      if (dbError) {
        console.error('Failed to save chat history:', dbError);
        console.error('Error details:', {
          message: dbError.message,
          details: dbError.details,
          hint: dbError.hint,
          code: dbError.code
        });
      } else {
        console.log('Successfully saved chat history:', data);
      }
    } catch (dbError) {
      console.error('Database error:', dbError);
    }

    return new Response(JSON.stringify({ results }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: (error as Error)?.message || "Unknown error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
} 
