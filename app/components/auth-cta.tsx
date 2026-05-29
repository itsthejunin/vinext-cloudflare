"use client";

import Link from "next/link";
import { useSession } from "@/app/lib/auth-client";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Badge } from "@/app/components/ui/badge";
import { Skeleton } from "@/app/components/ui/skeleton";

const publicRoutes = [
  { href: "/blog", label: "Blog", description: "Read all posts — no sign-in needed" },
  { href: "/about", label: "About", description: "Public info page" },
];

const privateRoutes = [
  { href: "/dashboard", label: "Dashboard", description: "Your stats and session details" },
  { href: "/profile", label: "Profile", description: "View your account info" },
];

export function AuthCTA() {
  const { data: session, isPending } = useSession();

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        {/* Public routes */}
        <Card className="border-green-200 dark:border-green-900">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">Public Routes</CardTitle>
              <Badge variant="secondary" className="text-green-700 dark:text-green-400">
                No auth required
              </Badge>
            </div>
            <CardDescription>Accessible to everyone</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {publicRoutes.map((r) => (
              <Link
                key={r.href}
                href={r.href}
                className="flex items-center justify-between p-2 rounded-md hover:bg-accent transition-colors group"
              >
                <div>
                  <p className="text-sm font-medium group-hover:text-accent-foreground">{r.label}</p>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                </div>
                <span className="text-muted-foreground text-xs">→</span>
              </Link>
            ))}
          </CardContent>
        </Card>

        {/* Private routes */}
        <Card className="border-orange-200 dark:border-orange-900">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <CardTitle className="text-base">Private Routes</CardTitle>
              <Badge className="text-xs">Auth required</Badge>
            </div>
            <CardDescription>Redirects to sign-in if unauthenticated</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {privateRoutes.map((r) => (
              <Link
                key={r.href}
                href={r.href}
                className="flex items-center justify-between p-2 rounded-md hover:bg-accent transition-colors group"
              >
                <div>
                  <p className="text-sm font-medium group-hover:text-accent-foreground">{r.label}</p>
                  <p className="text-xs text-muted-foreground">{r.description}</p>
                </div>
                <span className="text-muted-foreground text-xs">→</span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Auth state CTA */}
      {isPending ? (
        <div className="flex gap-3">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
        </div>
      ) : session ? (
        <div className="flex items-center gap-3 flex-wrap">
          <p className="text-sm text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{session.user.name}</span>
          </p>
          <Button size="sm" asChild>
            <Link href="/dashboard">Go to Dashboard →</Link>
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-3 flex-wrap">
          <p className="text-sm text-muted-foreground">
            Sign in to access private routes
          </p>
          <Button size="sm" asChild>
            <Link href="/auth/sign-up">Get started</Link>
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/auth/sign-in">Sign in</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
