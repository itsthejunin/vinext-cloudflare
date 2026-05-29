"use client";

import { useEffect, useState } from "react";
import { useAgent } from "agents/react";
import { Button } from "@/app/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Input } from "@/app/components/ui/input";
import { toast } from "sonner";
import { Bell, BellOff, Send } from "lucide-react";

function base64urlToUint8Array(base64url: string): Uint8Array {
  const padded = base64url + "=".repeat((4 - (base64url.length % 4)) % 4);
  const binary = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function PushNotificationsDemo({ userId = "anonymous" }: { userId?: string }) {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [message, setMessage] = useState("Hello from the agent!");
  const [delay, setDelay] = useState(5);
  const [isLoading, setIsLoading] = useState(false);

  const agent = useAgent({
    agent: "ReminderAgent",
    name: userId,
  });

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      console.warn("Push notifications are not supported in this browser.");
      return;
    }

    navigator.serviceWorker.register("/sw.js").then((reg) => {
      reg.pushManager.getSubscription().then((sub) => {
        setIsSubscribed(!!sub);
      });
    });
  }, []);

  async function handleSubscribe() {
    setIsLoading(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        toast.error("Permission not granted for notifications");
        return;
      }

      const vapidPublicKey = await agent.call("getVapidPublicKey");
      const reg = await navigator.serviceWorker.ready;
      
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64urlToUint8Array(vapidPublicKey).buffer,
      });

      const subJson = subscription.toJSON();
      await agent.call("subscribe", [
        {
          endpoint: subJson.endpoint!,
          expirationTime: subJson.expirationTime ?? null,
          keys: subJson.keys as any,
        },
      ]);

      setIsSubscribed(true);
      toast.success("Subscribed to push notifications!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to subscribe");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleUnsubscribe() {
    setIsLoading(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.getSubscription();
      if (subscription) {
        await agent.call("unsubscribe", [subscription.endpoint]);
        await subscription.unsubscribe();
      }
      setIsSubscribed(false);
      toast.success("Unsubscribed from push notifications");
    } catch (err) {
      console.error(err);
      toast.error("Failed to unsubscribe");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCreateReminder() {
    if (!isSubscribed) {
      toast.error("Please subscribe first");
      return;
    }

    setIsLoading(true);
    try {
      await agent.call("createReminder", [message, Number(delay)]);
      toast.success(`Reminder scheduled in ${delay} seconds!`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to create reminder");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Push Notifications
        </CardTitle>
        <CardDescription>
          Test browser push notifications via Cloudflare Agents.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
          <div className="space-y-1">
            <p className="text-sm font-medium leading-none">
              Status: {isSubscribed ? "Subscribed" : "Not Subscribed"}
            </p>
            <p className="text-xs text-muted-foreground">
              {isSubscribed 
                ? "You will receive notifications even if the tab is closed." 
                : "Subscribe to receive reminders."}
            </p>
          </div>
          <Button 
            variant={isSubscribed ? "outline" : "default"} 
            onClick={isSubscribed ? handleUnsubscribe : handleSubscribe}
            disabled={isLoading}
          >
            {isSubscribed ? (
              <>
                <BellOff className="mr-2 h-4 w-4" /> Unsubscribe
              </>
            ) : (
              <>
                <Bell className="mr-2 h-4 w-4" /> Subscribe
              </>
            )}
          </Button>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Notification Message</label>
          <Input 
            value={message} 
            onChange={(e) => setMessage(e.target.value)} 
            placeholder="Type your reminder..."
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Delay (seconds)</label>
          <Input 
            type="number" 
            value={delay} 
            onChange={(e) => setDelay(Number(e.target.value))} 
            min={1}
          />
        </div>

        <Button 
          className="w-full" 
          onClick={handleCreateReminder} 
          disabled={!isSubscribed || isLoading}
        >
          <Send className="mr-2 h-4 w-4" /> Schedule Reminder
        </Button>
      </CardContent>
    </Card>
  );
}
