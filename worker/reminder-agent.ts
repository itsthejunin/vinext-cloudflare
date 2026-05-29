import { Agent, callable } from "agents";
import webpush from "web-push";

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  CACHE: KVNamespace;
  UPLOADS: R2Bucket;
  TASK_QUEUE: Queue;
  AI: Ai;
  CONTENT_WORKFLOW: Workflow;
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  VAPID_SUBJECT: string;
  ReminderAgent: DurableObjectNamespace;
}

type Subscription = {
  endpoint: string;
  expirationTime: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
};

type Reminder = {
  id: string;
  message: string;
  scheduledAt: number;
  sent: boolean;
};

type ReminderAgentState = {
  subscriptions: Subscription[];
  reminders: Reminder[];
};

export class ReminderAgent extends Agent<Env, ReminderAgentState> {
  initialState: ReminderAgentState = {
    subscriptions: [],
    reminders: [],
  };

  @callable()
  getVapidPublicKey(): string {
    return this.env.VAPID_PUBLIC_KEY;
  }

  @callable()
  async subscribe(subscription: Subscription): Promise<{ ok: boolean }> {
    const exists = this.state.subscriptions.some(
      (s) => s.endpoint === subscription.endpoint,
    );
    if (!exists) {
      this.setState({
        ...this.state,
        subscriptions: [...this.state.subscriptions, subscription],
      });
    }
    return { ok: true };
  }

  @callable()
  async unsubscribe(endpoint: string): Promise<{ ok: boolean }> {
    this.setState({
      ...this.state,
      subscriptions: this.state.subscriptions.filter(
        (s) => s.endpoint !== endpoint,
      ),
    });
    return { ok: true };
  }

  @callable()
  async createReminder(
    message: string,
    delaySeconds: number,
  ): Promise<Reminder> {
    const id = crypto.randomUUID();
    const scheduledAt = Date.now() + delaySeconds * 1000;
    const reminder: Reminder = { id, message, scheduledAt, sent: false };

    this.setState({
      ...this.state,
      reminders: [...this.state.reminders, reminder],
    });

    await this.schedule(delaySeconds, "sendReminder", { id, message });
    return reminder;
  }

  async sendReminder(payload: { id: string; message: string }) {
    webpush.setVapidDetails(
      this.env.VAPID_SUBJECT,
      this.env.VAPID_PUBLIC_KEY,
      this.env.VAPID_PRIVATE_KEY,
    );

    const deadEndpoints: string[] = [];

    await Promise.all(
      this.state.subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            sub,
            JSON.stringify({
              title: "Reminder",
              body: payload.message,
              tag: `reminder-${payload.id}`,
            }),
          );
        } catch (err: any) {
          if (err.statusCode === 404 || err.statusCode === 410) {
            deadEndpoints.push(sub.endpoint);
          }
        }
      }),
    );

    if (deadEndpoints.length > 0) {
      this.setState({
        ...this.state,
        subscriptions: this.state.subscriptions.filter(
          (s) => !deadEndpoints.includes(s.endpoint),
        ),
      });
    }

    this.setState({
      ...this.state,
      reminders: this.state.reminders.map((r) =>
        r.id === payload.id ? { ...r, sent: true } : r,
      ),
    });

    this.broadcast(
      JSON.stringify({
        type: "reminder_sent",
        id: payload.id,
        timestamp: Date.now(),
      }),
    );
  }
}
