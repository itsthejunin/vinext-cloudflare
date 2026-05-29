import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { count } from "drizzle-orm";
import { Avatar, AvatarFallback, AvatarImage } from "@/app/components/ui/avatar";
import { Badge } from "@/app/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Separator } from "@/app/components/ui/separator";
import { getDb } from "@/app/lib/db";
import { posts } from "@/app/lib/db/schema";
import { PushNotificationsDemo } from "@/app/components/push-notifications-demo";

async function getSession() {
  try {
    const mod = await import("cloudflare:workers");
    const env = (mod as any).env ?? null;
    if (!env?.DB) return null;
    const { createAuth } = await import("@/lib/auth");
    const h = await headers();
    return createAuth(env).api.getSession({ headers: h });
  } catch {
    return null;
  }
}

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");

  const db = await getDb();
  const postCount = db
    ? ((await db.select({ value: count() }).from(posts).get())?.value ?? 0)
    : 0;

  const initials =
    session.user.name
      ?.split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ?? "?";

  return (
    <main className="max-w-4xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-8">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <Badge>Private</Badge>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Welcome back</CardTitle>
            <CardDescription>You are authenticated</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-4">
            <Avatar className="h-14 w-14">
              <AvatarImage src={session.user.image ?? undefined} />
              <AvatarFallback className="text-lg">{initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="font-semibold text-lg truncate">{session.user.name}</p>
              <p className="text-sm text-muted-foreground truncate">{session.user.email}</p>
              {session.user.emailVerified && (
                <Badge variant="secondary" className="mt-1 text-xs">
                  Verified
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stats</CardTitle>
            <CardDescription>Application data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Total posts</span>
              <span className="font-semibold">{postCount}</span>
            </div>
            <Separator />
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Session expires</span>
              <span className="text-sm font-mono">
                {new Date(session.session.expiresAt).toLocaleDateString()}
              </span>
            </div>
            <Separator />
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Member since</span>
              <span className="text-sm">
                {new Date(session.user.createdAt).toLocaleDateString()}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mt-6">
        <PushNotificationsDemo userId={session.user.id} />
        
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Session Details</CardTitle>
            <CardDescription>Raw session data</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="text-xs bg-muted rounded-md p-4 overflow-auto max-h-[300px]">
              {JSON.stringify(
                {
                  user: {
                    id: session.user.id,
                    name: session.user.name,
                    email: session.user.email,
                    emailVerified: session.user.emailVerified,
                    createdAt: session.user.createdAt,
                  },
                  session: {
                    id: session.session.id,
                    expiresAt: session.session.expiresAt,
                  },
                },
                null,
                2,
              )}
            </pre>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
