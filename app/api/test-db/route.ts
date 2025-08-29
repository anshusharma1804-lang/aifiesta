import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    // Test basic connection
    const { data: connectionTest, error: connectionError } = await supabase
      .from('chat_history')
      .select('count')
      .limit(1);

    if (connectionError) {
      return new Response(
        JSON.stringify({ 
          error: "Database connection failed", 
          details: connectionError 
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    // Test table structure
    const { data: tableInfo, error: tableError } = await supabase
      .rpc('get_table_info', { table_name: 'chat_history' })
      .single();

    return new Response(
      JSON.stringify({ 
        success: true, 
        connection: "OK",
        tableExists: !tableError,
        tableInfo: tableInfo || "Table info not available"
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ 
        error: "Test failed", 
        details: (error as Error).message 
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
