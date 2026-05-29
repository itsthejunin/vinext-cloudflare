import Link from "next/link";
import { getDb } from "@/app/lib/db";
import { listPosts } from "@/app/lib/db/queries";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Badge } from "@/app/components/ui/badge";

export default async function BlogPage() {
  const db = await getDb();
  const posts = db ? await listPosts(db) : [];

  return (
    <main className="max-w-4xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-2">
        <h1 className="text-3xl font-bold">Blog</h1>
        <Badge variant="secondary">Public</Badge>
      </div>
      <p className="text-muted-foreground mb-8">
        Anyone can read these posts — no authentication required.
      </p>

      {posts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No posts yet.{" "}
            <Link href="/d1" className="text-primary hover:underline">
              Create some posts
            </Link>{" "}
            first.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <Card key={post.uid} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">{post.title}</CardTitle>
                {post.aiSummary && (
                  <CardDescription className="line-clamp-2">{post.aiSummary}</CardDescription>
                )}
              </CardHeader>
              {post.aiTags && (
                <CardContent>
                  <div className="flex flex-wrap gap-1.5">
                    {post.aiTags.split(",").map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag.trim()}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
