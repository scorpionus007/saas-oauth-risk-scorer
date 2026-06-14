import { NextResponse } from "next/server";
import { solaExploreData } from "@/lib/sola-server";

export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Missing Sola credentials" }, { status: 401 });
  }

  let question: string;
  try {
    const body = await req.json();
    question = body.question;
    if (!question || typeof question !== "string") {
      return NextResponse.json({ error: "question is required" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const result = await solaExploreData(auth, question);
  if (result.error) {
    return NextResponse.json(result, { status: 502 });
  }

  return NextResponse.json(result);
}
