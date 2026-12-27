export async function GET() {
  return Response.json({
    supabaseUrl: process.env.SUPABASE_URL || "https://lwlqaecpjhekhyvthbjv.supabase.co",
    supabaseKey: process.env.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_E01xRPoopNfjoCYIdz7Hwg_GADSrLCG"
  });
}
