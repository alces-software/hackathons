import { NextResponse } from "next/server";

// Credential verification proxy. Login forms verify a username + password pair against
// the banking service here before anything is stored in the browser; the banking
// service's own POST /users/login answers 204 for a valid pair and 401 otherwise and
// has no side effects, so this is a pure check.
const bankingApiUrl = process.env.BANKING_API_URL ?? "http://10.151.0.85:3000/api/v1";

export async function POST(request: Request) {
  let body: { username?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { username?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: "The login request must be valid JSON." }, { status: 400 });
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!username || !password) {
    return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
  }

  try {
    const response = await fetch(`${bankingApiUrl}/users/login`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
      cache: "no-store",
    });
    if (response.status === 204) return new Response(null, { status: 204 });
    if (response.status === 401) {
      const details = await response.json().catch(() => null) as { message?: string } | null;
      return NextResponse.json({ error: details?.message || "That banking account rejected these credentials." }, { status: 401 });
    }
    // Anything else (500s, odd statuses) reads as a verification failure; surface it.
    const details = await response.json().catch(() => null) as { message?: string; error?: unknown } | null;
    const message = details?.message || (typeof details?.error === "string" ? details.error : undefined) || `Credential verification failed with status ${response.status}.`;
    return NextResponse.json({ error: message }, { status: 502 });
  } catch {
    return NextResponse.json({ error: "The banking service could not be reached." }, { status: 502 });
  }
}
