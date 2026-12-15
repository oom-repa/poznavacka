import { auth } from "@/lib/auth";
import { isEmailAllowed } from "@/lib/allowed-emails";
import { resolveDemoLogin } from "@/lib/demo-account";

type Context = { params: Promise<{ path: string[] }> };

export function GET(request: Request, context: Context) {
  return auth().handler().GET(request, context);
}

export async function POST(request: Request, context: Context) {
  const pathname = new URL(request.url).pathname;
  // Registrace jen pro povolené e-maily (env ALLOWED_EMAILS); přihlášení beze změny.
  if (pathname.endsWith("/sign-up/email")) {
    const body = (await request.clone().json().catch(() => null)) as { email?: unknown } | null;
    if (!isEmailAllowed(String(body?.email ?? ""), process.env.ALLOWED_EMAILS)) {
      return Response.json({ message: "Registrace je jen pro pozvané" }, { status: 403 });
    }
  }
  if (pathname.endsWith("/sign-in/email")) return demoSignIn(request, context);
  return auth().handler().POST(request, context);
}

// Přihlášení demo jménem a heslem `demo` přeloží na demo účet; jeho heslo je jen v env DEMO_PASSWORD.
// Když demo účet ještě neexistuje, založí ho (registrace rovnou přihlásí), takže demo nepotřebuje ruční přípravu.
async function demoSignIn(request: Request, context: Context): Promise<Response> {
  const body = (await request.clone().json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return auth().handler().POST(request, context);
  const login = resolveDemoLogin(String(body.email ?? ""), String(body.password ?? ""), process.env.DEMO_PASSWORD);
  if (!login.account) return auth().handler().POST(request, context);

  const forward = (payload: Record<string, unknown>) =>
    new Request(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(payload) });

  const credentials = { email: login.email, password: login.password };
  const signIn = await auth().handler().POST(forward({ ...body, ...credentials }), context);
  if (signIn.ok) return signIn;

  const signUp = await auth()
    .handler()
    .POST(forward({ ...credentials, name: login.account.name }), { params: Promise.resolve({ path: ["sign-up", "email"] }) });
  if (signUp.ok) return signUp;
  console.error("Demo účet se nepodařilo založit", signUp.status, await signUp.text().catch(() => ""));
  return signIn;
}
