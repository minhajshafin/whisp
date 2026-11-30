import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { io } from "socket.io-client";
import { SocketContext } from "@/context/socketContext";
import { useAuth } from "@/hooks/useAuth";
import * as messageAPI from "@/api/messageAPI";
import * as notificationAPI from "@/api/notificationAPI";
import * as friendAPI from "@/api/friendAPI";

const getSocketOrigin = () => {
  const apiUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
  return apiUrl.replace(/\/api\/?$/, "");
};

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const activeChatFriendRef = useRef(null);
  const listenersRef = useRef(new Map());

  const [onlineFriendIds, setOnlineFriendIds] = useState(() => new Set());
  const [unreadByFriend, setUnreadByFriend] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [pendingFriendRequests, setPendingFriendRequests] = useState(0);

  const userId = user?._id || null;

  const dispatchToListeners = useCallback((event, payload) => {
    const handlers = listenersRef.current.get(event);
    if (!handlers) return;
    for (const handler of handlers) {
      handler(payload);
    }
  }, []);

  const refreshFriendRequestsCount = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await friendAPI.getIncomingRequests();
      setPendingFriendRequests(
        Array.isArray(res.data) ? res.data.length : 0
      );
    } catch {
      // ignore
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setOnlineFriendIds(new Set());
      setUnreadByFriend({});
      setNotifications([]);
      setUnreadNotifications(0);
      setPendingFriendRequests(0);
      return;
    }

    let cancelled = false;

    const loadInitialState = async () => {
      try {
        const [unreadRes, notifRes, reqRes] = await Promise.all([
          messageAPI.getUnreadCounts(),
          notificationAPI.getNotifications({ limit: 25 }),
          friendAPI.getIncomingRequests(),
        ]);
        if (cancelled) return;
        setUnreadByFriend(unreadRes.data?.byFriend || {});
        setNotifications(notifRes.data?.notifications || []);
        setUnreadNotifications(notifRes.data?.unreadCount || 0);
        setPendingFriendRequests(
          Array.isArray(reqRes.data) ? reqRes.data.length : 0
        );
      } catch {
        // Ignore transient initial fetch errors
      }
    };

    loadInitialState();

    const token = localStorage.getItem("token");
    if (!token) return;

    const socket = io(getSocketOrigin(), {
      auth: { token },
      withCredentials: true,
    });
    socketRef.current = socket;

    socket.on("presence:online", (friendIds) => {
      setOnlineFriendIds(new Set(Array.isArray(friendIds) ? friendIds : []));
    });

    socket.on("presence:update", ({ userId: friendId, online } = {}) => {
      if (!friendId) return;
      setOnlineFriendIds((prev) => {
        const next = new Set(prev);
        if (online) next.add(friendId);
        else next.delete(friendId);
        return next;
      });
    });

    socket.on("notification:new", (notification) => {
      if (!notification?._id) return;
      setNotifications((prev) => {
        if (prev.some((n) => n._id === notification._id)) return prev;
        return [notification, ...prev].slice(0, 50);
      });
      setUnreadNotifications((prev) => prev + 1);
      if (notification.type === "friend_request") {
        setPendingFriendRequests((prev) => prev + 1);
      }
      dispatchToListeners("notification:new", notification);
    });

    socket.on("message:new", (msg) => {
      const senderId = msg?.sender?._id || msg?.sender;
      if (
        senderId &&
        senderId !== userId &&
        activeChatFriendRef.current !== senderId
      ) {
        setUnreadByFriend((prev) => ({
          ...prev,
          [senderId]: (prev[senderId] || 0) + 1,
        }));
      }
      dispatchToListeners("message:new", msg);
    });

    socket.on("message:read", (payload) => {
      dispatchToListeners("message:read", payload);
    });

    socket.on("conversation:read", ({ friendId } = {}) => {
      if (!friendId) return;
      setUnreadByFriend((prev) => {
        if (!prev[friendId]) return prev;
        const next = { ...prev };
        delete next[friendId];
        return next;
      });
    });

    socket.on("typing:update", (payload) => {
      dispatchToListeners("typing:update", payload);
    });

    return () => {
      cancelled = true;
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [userId, dispatchToListeners]);

  const setActiveChatFriend = useCallback((friendId) => {
    activeChatFriendRef.current = friendId || null;
  }, []);

  const clearUnreadForFriend = useCallback((friendId) => {
    if (!friendId) return;
    setUnreadByFriend((prev) => {
      if (!prev[friendId]) return prev;
      const next = { ...prev };
      delete next[friendId];
      return next;
    });
  }, []);

  const markNotificationRead = useCallback(async (id, wasUnread) => {
    try {
      await notificationAPI.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, read: true } : n))
      );
      if (wasUnread) {
        setUnreadNotifications((prev) => Math.max(0, prev - 1));
      }
    } catch {
      // ignore
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    try {
      await notificationAPI.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadNotifications(0);
    } catch {
      // ignore
    }
  }, []);

  const clearAllNotifications = useCallback(async () => {
    try {
      await notificationAPI.clearNotifications();
      setNotifications([]);
      setUnreadNotifications(0);
    } catch {
      // ignore
    }
  }, []);

  const emitTyping = useCallback((receiverId, isTyping) => {
    if (!socketRef.current || !receiverId) return;
    socketRef.current.emit(isTyping ? "typing:start" : "typing:stop", {
      receiverId,
    });
  }, []);

  const subscribe = useCallback((event, handler) => {
    if (!listenersRef.current.has(event)) {
      listenersRef.current.set(event, new Set());
    }
    listenersRef.current.get(event).add(handler);
    return () => {
      const set = listenersRef.current.get(event);
      if (set) {
        set.delete(handler);
        if (set.size === 0) listenersRef.current.delete(event);
      }
    };
  }, []);

  const totalUnreadMessages = useMemo(
    () => Object.values(unreadByFriend).reduce((sum, n) => sum + (n || 0), 0),
    [unreadByFriend]
  );

  return (
    <SocketContext.Provider
      value={{
        onlineFriendIds,
        unreadByFriend,
        totalUnreadMessages,
        notifications,
        unreadNotifications,
        pendingFriendRequests,
        refreshFriendRequestsCount,
        setActiveChatFriend,
        clearUnreadForFriend,
        markNotificationRead,
        markAllNotificationsRead,
        clearAllNotifications,
        emitTyping,
        subscribe,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}
