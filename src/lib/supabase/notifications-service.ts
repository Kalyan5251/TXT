import { createClient } from "./client";

export interface NotificationPayload {
  recipient_id: string;
  actor_id?: string | null;
  type: 'follow' | 'like' | 'comment' | 'share' | 'bookmark' | 'mention' | 'track_update' | 'ai_alert' | 'system_alert';
  title: string;
  message: string;
  entity_id?: string | null;
  entity_type: 'post' | 'article' | 'comment' | 'track' | 'profile' | 'message' | 'system' | 'ai';
}

const supabase = createClient();

/**
 * Creates a notification for a user, checking their notification preferences first.
 */
export async function triggerNotification(payload: NotificationPayload) {
  try {
    // 1. Fetch recipient's notification preferences
    const { data: prefs, error: prefsError } = await supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", payload.recipient_id)
      .maybeSingle();

    if (prefsError) {
      console.warn("Could not load recipient notification preferences, proceeding with defaults:", prefsError);
    }

    // 2. Check if notification type is disabled by preferences
    if (prefs) {
      const isSocial = ['follow', 'like', 'comment', 'mention'].includes(payload.type);
      const isContent = ['share', 'bookmark'].includes(payload.type);
      const isTrack = payload.type === 'track_update';
      const isAi = payload.type === 'ai_alert';
      const isSystem = payload.type === 'system_alert';

      if (isSocial && !prefs.social_notifications) return null;
      if (isContent && !prefs.content_notifications) return null;
      if (isTrack && !prefs.track_notifications) return null;
      if (isAi && !prefs.ai_notifications) return null;
      if (isSystem && !prefs.system_notifications) return null;
    }

    // 3. Insert notification
    const { data, error } = await supabase
      .from("notifications")
      .insert({
        recipient_id: payload.recipient_id,
        actor_id: payload.actor_id || null,
        type: payload.type,
        title: payload.title,
        message: payload.message,
        entity_id: payload.entity_id || null,
        entity_type: payload.entity_type,
        is_read: false
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Failed to trigger notification:", error);
    return null;
  }
}

/**
 * Marks a notification as read and logs the read event.
 */
export async function markNotificationAsRead(notificationId: string, userId: string) {
  try {
    // Update main notification read status
    const { error: updateError } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId)
      .eq("recipient_id", userId);

    if (updateError) throw updateError;

    // Log to granular reads history
    const { error: readLogError } = await supabase
      .from("notification_reads")
      .insert({
        notification_id: notificationId,
        user_id: userId
      })
      .select();

    if (readLogError && readLogError.code !== "23505") { // Ignore unique constraint duplicate logs
      console.warn("Could not log granular read receipt details:", readLogError);
    }

    return true;
  } catch (error) {
    console.error("Failed to mark notification as read:", error);
    return false;
  }
}

/**
 * Marks all notifications for a user as read.
 */
export async function markAllNotificationsRead(userId: string) {
  try {
    // Select all unread notifications first to insert read logs
    const { data: unread } = await supabase
      .from("notifications")
      .select("id")
      .eq("recipient_id", userId)
      .eq("is_read", false);

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("recipient_id", userId)
      .eq("is_read", false);

    if (error) throw error;

    if (unread && unread.length > 0) {
      const readLogs = unread.map(n => ({
        notification_id: n.id,
        user_id: userId
      }));
      await supabase.from("notification_reads").insert(readLogs);
    }

    return true;
  } catch (error) {
    console.error("Failed to mark all notifications read:", error);
    return false;
  }
}

/**
 * Deletes / archives a notification.
 */
export async function deleteNotification(notificationId: string, userId: string) {
  try {
    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("id", notificationId)
      .eq("recipient_id", userId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Failed to delete notification:", error);
    return false;
  }
}

/**
 * Fetches user preferences.
 */
export async function getNotificationPreferences(userId: string) {
  try {
    const { data, error } = await supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Failed to get notification preferences:", error);
    return null;
  }
}

/**
 * Updates user preferences.
 */
export async function updateNotificationPreferences(userId: string, prefs: Partial<any>) {
  try {
    const { data, error } = await supabase
      .from("notification_preferences")
      .upsert({
        user_id: userId,
        ...prefs,
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error("Failed to update notification preferences:", error);
    return null;
  }
}
