import { apiRequest } from "./client.js";

const PATH = "/api/notification-settings";

export const fetchNotificationSettings = () => apiRequest(PATH);
export const saveNotificationSettings = (settings) => apiRequest(PATH, { method: "PUT", body: settings });
