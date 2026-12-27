const PRIMARY_MODELS = [
  {
    id: "nvidia/nemotron-3.5-super-vl-120b-a12b",
    label: "Nemotron 3.5 Super 120B",
    badge: "Recommended",
    status: "working",
    note: "Verified working model (chat + reasoning)"
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b",
    label: "Nemotron 3 Ultra 550B",
    badge: "404 Pending",
    status: "unavailable",
    note: "Requires NVIDIA Support to enable Public API Endpoint"
  }
];

export async function GET() {
  try {
    return Response.json({ models: PRIMARY_MODELS });
  } catch (err) {
    console.error("Failed to list models:", err);
    return Response.json({ models: PRIMARY_MODELS }, { status: 200 });
  }
}
