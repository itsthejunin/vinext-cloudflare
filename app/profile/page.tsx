import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/app/components/ui/avatar";
import { Badge } from "@/app/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/app/components/ui/card";
import { Label } from "@/app/components/ui/label";
import { Separator } from "@/app/components/ui/separator";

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

export default async function ProfilePage() {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");

  const { user } = session;

  const initials =
    user.name
      ?.split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ?? "?";

  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-8">
        <h1 className="text-3xl font-bold">Profile</h1>
        <Badge>Private</Badge>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-4 pb-2">
          <Avatar className="h-16 w-16 shrink-0">
            <AvatarImage src={user.image ?? undefined} />
            <AvatarFallback className="text-xl">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <CardTitle className="truncate">{user.name}</CardTitle>
            <CardDescription className="truncate">{user.email}</CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          <Separator />

          <div className="grid gap-4">
            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                User ID
              </Label>
              <p className="text-sm font-mono mt-1 break-all">{user.id}</p>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                Name
              </Label>
              <p className="text-sm mt-1">{user.name}</p>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                Email
              </Label>
              <p className="text-sm mt-1">{user.email}</p>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                Email Verified
              </Label>
              <div className="mt-1">
                <Badge variant={user.emailVerified ? "default" : "secondary"}>
                  {user.emailVerified ? "Verified" : "Not verified"}
                </Badge>
              </div>
            </div>

            <div>
              <Label className="text-xs text-muted-foreground uppercase tracking-wide">
                Member since
              </Label>
              <p className="text-sm mt-1">
                {new Date(user.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
