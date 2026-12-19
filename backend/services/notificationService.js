import Notification from "../models/Notification.js";

export async function notify(user, title, message, type = "general", relatedId = null) {
  if (!user) return;
  return Notification.create({ user, title, message, type, relatedId });
}
