import { NextResponse } from "next/server";
import { solaExecuteSql } from "@/lib/sola-server";

export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Missing Sola credentials" }, { status: 401 });
  }

  let sql: string;
  try {
    const body = await req.json();
    sql = body.sql;
    if (!sql || typeof sql !== "string") {
      return NextResponse.json({ error: "sql is required" }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const result = await solaExecuteSql(auth, sql);
  if (result.error) {
    return NextResponse.json(result, { status: 502 });
  }

  return NextResponse.json(result);
}
