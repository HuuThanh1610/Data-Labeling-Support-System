import { useEffect, useMemo, useRef } from "react";
import { subscribeToTopic } from "../util/realtime/wsClient";

// Chuẩn hóa danh sách topic: bỏ rỗng, trim chuỗi và loại trùng.
const normalizeTopics = (topics) => {
  const uniqueTopics = new Set(
    (Array.isArray(topics) ? topics : [])
      .map((topic) => String(topic || "").trim())
      .filter(Boolean),
  );
  return [...uniqueTopics];
};

// Hook đăng ký WebSocket topic và gọi onRefresh khi có sự kiện mới.
// Hỗ trợ debounce để tránh refresh dồn dập khi nhận nhiều message liên tiếp.
export const useRealtimeRefresh = ({
  topics = [],
  enabled = true,
  debounceMs = 0,
  onRefresh,
}) => {
  const topicsKey = useMemo(
    () => normalizeTopics(topics).join("|"),
    [topics],
  );
  const onRefreshRef = useRef(onRefresh);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    const topicsList = topicsKey ? topicsKey.split("|") : [];
    if (!enabled) return undefined;
    if (topicsList.length === 0) return undefined;
    if (typeof onRefreshRef.current !== "function") return undefined;

    let timerId = null;

    const invokeRefresh = (context) => {
      if (debounceMs <= 0) {
        onRefreshRef.current?.(context);
        return;
      }

      if (timerId) {
        clearTimeout(timerId);
      }
      timerId = setTimeout(() => {
        onRefreshRef.current?.(context);
      }, debounceMs);
    };

    const unsubscribers = topicsList.map((topic) =>
      subscribeToTopic(topic, (payload, message, matchedTopic) => {
        invokeRefresh({
          topic: matchedTopic,
          payload,
          message,
        });
      }),
    );

    return () => {
      if (timerId) {
        clearTimeout(timerId);
      }
      unsubscribers.forEach((unsubscribe) => {
        unsubscribe?.();
      });
    };
  }, [debounceMs, enabled, topicsKey]);
};

export default useRealtimeRefresh;
