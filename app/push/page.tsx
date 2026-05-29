import { PushNotificationsDemo } from "@/app/components/push-notifications-demo";

export default function PushPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-6">Push Notifications Demo</h1>
      <p className="text-muted-foreground mb-8">
        This page demonstrates how to use the Cloudflare Agents SDK to send web push notifications.
      </p>
      <PushNotificationsDemo userId="demo-user" />
    </main>
  );
}
