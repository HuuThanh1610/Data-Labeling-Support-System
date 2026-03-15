import { Client } from "@stomp/stompjs";
import { baseURL } from "../../constant/common";
import { getCookie } from "../../helper/cookie";

const normalizeTopic = (topic) => String(topic || "").trim();

const parsePayload = (body) => {
  if (typeof body !== "string") return body ?? null;
  const trimmed = body.trim();
  if (!trimmed) return null;

  try {
    return JSON.parse(trimmed);
  } catch {
    return trimmed;
  }
};

const topicEntries = new Map();
let stompClient = null;

const markAllSubscriptionsStale = () => {
  topicEntries.forEach((entry) => {
    entry.subscription = null;
  });
};

const getConnectHeaders = () => {
  const token = getCookie("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const toWebSocketBase = (url) => {
  const normalizedUrl = String(url || "").trim().replace(/\/$/, "");
  if (!normalizedUrl) return "";

  if (normalizedUrl.startsWith("https://")) {
    return `wss://${normalizedUrl.slice("https://".length)}`;
  }
  if (normalizedUrl.startsWith("http://")) {
    return `ws://${normalizedUrl.slice("http://".length)}`;
  }
  return normalizedUrl;
};

const subscribeTopicIfConnected = (topic, entry) => {
  if (!stompClient?.connected) return;
  if (!entry || entry.subscription) return;

  entry.subscription = stompClient.subscribe(topic, (message) => {
    const payload = parsePayload(message.body);
    entry.handlers.forEach((handler) => {
      try {
        handler(payload, message, topic);
      } catch {
        // Keep message pipeline alive even if one handler throws.
      }
    });
  });
};

const unsubscribeTopic = (entry) => {
  if (!entry?.subscription) return;
  entry.subscription.unsubscribe();
  entry.subscription = null;
};

const deactivateIfIdle = () => {
  if (topicEntries.size > 0) return;
  if (!stompClient) return;

  const clientToDeactivate = stompClient;
  stompClient = null;
  void clientToDeactivate.deactivate();
};

const ensureClient = () => {
  if (stompClient) return stompClient;

  stompClient = new Client({
    // baseURL is "<origin>/<context-path>", e.g. "http://localhost:8080/api".
    // STOMP endpoint is registered at "/ws", so final URL should be "/api/ws".
    brokerURL: `${toWebSocketBase(baseURL)}/ws`,
    reconnectDelay: 5000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    connectHeaders: getConnectHeaders(),
    debug: () => {},
    onConnect: () => {
      topicEntries.forEach((entry, topic) => {
        subscribeTopicIfConnected(topic, entry);
      });
    },
    onDisconnect: () => {
      markAllSubscriptionsStale();
    },
    onWebSocketClose: () => {
      markAllSubscriptionsStale();
    },
  });

  stompClient.activate();
  return stompClient;
};

export const subscribeToTopic = (topic, handler) => {
  const normalizedTopic = normalizeTopic(topic);
  if (!normalizedTopic || typeof handler !== "function") {
    return () => {};
  }

  let entry = topicEntries.get(normalizedTopic);
  if (!entry) {
    entry = {
      handlers: new Set(),
      subscription: null,
    };
    topicEntries.set(normalizedTopic, entry);
  }

  entry.handlers.add(handler);
  ensureClient();
  subscribeTopicIfConnected(normalizedTopic, entry);

  return () => {
    const currentEntry = topicEntries.get(normalizedTopic);
    if (!currentEntry) return;

    currentEntry.handlers.delete(handler);
    if (currentEntry.handlers.size > 0) return;

    unsubscribeTopic(currentEntry);
    topicEntries.delete(normalizedTopic);
    deactivateIfIdle();
  };
};
