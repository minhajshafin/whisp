import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/hooks/useSocket";
import {
  getConversations,
  getConversation,
  sendMessage,
  markConversationRead,
} from "@/api/messageAPI";
import UserAvatar from "@/components/UserAvatar";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Send, MessageSquare, Users, ArrowLeft, Search } from "lucide-react";

export default function Messages() {
  const { friendId: paramFriendId } = useParams();
  const { user } = useAuth();
  const {
    onlineFriendIds,
    unreadByFriend,
    setActiveChatFriend,
    clearUnreadForFriend,
    emitTyping,
    subscribe,
  } = useSocket();

  const [friends, setFriends] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(true);
  const [friendFilter, setFriendFilter] = useState("");

  const [selectedFriend, setSelectedFriend] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [friendTyping, setFriendTyping] = useState(false);

  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  const chatEndRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    const load = async () => {
      try {
        setError("");
        const res = await getConversations();
        setFriends(res.data || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load conversations");
      } finally {
        setFriendsLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!paramFriendId || friends.length === 0) return;
    const match = friends.find((f) => f._id === paramFriendId);
    if (match) setSelectedFriend(match);
  }, [paramFriendId, friends]);

  const updateFriendLastMessage = useCallback((friendId, msg) => {
    if (!friendId || !msg) return;
    setFriends((prev) => {
      const updated = prev.map((f) =>
        f._id === friendId
          ? {
              ...f,
              lastMessage: {
                content: msg.content,
                sender: msg.sender?._id || msg.sender,
                createdAt: msg.createdAt,
              },
            }
          : f
      );
      return [...updated].sort((a, b) => {
        const ta = a.lastMessage?.createdAt
          ? new Date(a.lastMessage.createdAt).getTime()
          : 0;
        const tb = b.lastMessage?.createdAt
          ? new Date(b.lastMessage.createdAt).getTime()
          : 0;
        return tb - ta;
      });
    });
  }, []);

  const fetchConversation = useCallback(
    async (friendId) => {
      if (!friendId) return;
      setMessagesLoading(true);
      try {
        const res = await getConversation(friendId);
        setMessages(res.data);
        setError("");
        clearUnreadForFriend(friendId);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load messages");
      } finally {
        setMessagesLoading(false);
      }
    },
    [clearUnreadForFriend]
  );

  useEffect(() => {
    const selectedId = selectedFriend?._id || null;
    setActiveChatFriend(selectedId);
    setFriendTyping(false);

    if (!selectedId) return () => setActiveChatFriend(null);

    fetchConversation(selectedId);
    inputRef.current?.focus();

    return () => {
      setActiveChatFriend(null);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      if (isTypingRef.current) {
        emitTyping(selectedId, false);
        isTypingRef.current = false;
      }
    };
  }, [selectedFriend, fetchConversation, setActiveChatFriend, emitTyping]);

  // Subscribe to real-time messages, read receipts, and typing updates
  useEffect(() => {
    const selectedId = selectedFriend?._id;
    if (!user?._id) return;

    const unsubMessage = subscribe("message:new", (msg) => {
      const senderId = msg?.sender?._id || msg?.sender;
      const receiverId = msg?.receiver?._id || msg?.receiver;
      const otherPartyId = senderId === user._id ? receiverId : senderId;

      if (otherPartyId) {
        updateFriendLastMessage(otherPartyId, msg);
      }

      if (!selectedId) return;
      const belongsToOpenChat =
        (senderId === selectedId && receiverId === user._id) ||
        (senderId === user._id && receiverId === selectedId);
      if (!belongsToOpenChat) return;

      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });

      if (senderId === selectedId) {
        setFriendTyping(false);
        clearUnreadForFriend(selectedId);
        markConversationRead(selectedId).catch(() => {});
      }
    });

    const unsubTyping = subscribe("typing:update", ({ senderId, isTyping }) => {
      if (selectedId && senderId === selectedId) {
        setFriendTyping(Boolean(isTyping));
      }
    });

    const unsubRead = subscribe("message:read", ({ readerId, readAt }) => {
      if (!selectedId || readerId !== selectedId) return;
      setMessages((prev) =>
        prev.map((m) => {
          const senderId = m.sender?._id || m.sender;
          if (senderId === user._id && !m.readAt) {
            return { ...m, readAt: readAt || new Date().toISOString() };
          }
          return m;
        })
      );
    });

    return () => {
      unsubMessage();
      unsubTyping();
      unsubRead();
    };
  }, [
    selectedFriend,
    user?._id,
    subscribe,
    clearUnreadForFriend,
    updateFriendLastMessage,
  ]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setNewMessage(val);

    if (!selectedFriend?._id) return;
    if (!isTypingRef.current && val.trim().length > 0) {
      isTypingRef.current = true;
      emitTyping(selectedFriend._id, true);
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      if (isTypingRef.current && selectedFriend?._id) {
        isTypingRef.current = false;
        emitTyping(selectedFriend._id, false);
      }
    }, 1500);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = newMessage.trim();
    if (!text || !selectedFriend || isSending) return;
    setIsSending(true);
    setError("");

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (isTypingRef.current) {
      isTypingRef.current = false;
      emitTyping(selectedFriend._id, false);
    }

    try {
      const res = await sendMessage(selectedFriend._id, text);
      setMessages((prev) => {
        if (prev.some((m) => m._id === res.data._id)) return prev;
        return [...prev, res.data];
      });
      updateFriendLastMessage(selectedFriend._id, res.data);
      setNewMessage("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  const filteredFriends = useMemo(() => {
    const q = friendFilter.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter((f) => f.username?.toLowerCase().includes(q));
  }, [friends, friendFilter]);

  const isSelectedOnline = selectedFriend
    ? onlineFriendIds.has(selectedFriend._id)
    : false;

  return (
    <div className="max-w-5xl mx-auto px-2 sm:px-4 py-6">
      <div className="flex items-center gap-3 mb-6 animate-slide-up">
        <h1 className="text-2xl font-semibold text-neo-primary">Messages</h1>
        <span className="text-xl opacity-40">💬</span>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div
        className="neo-card-dot overflow-hidden animate-slide-up stagger-1"
        style={{ height: "calc(100vh - 200px)", minHeight: "460px" }}
      >
        <div className="flex h-full">
          {/* Sidebar: friends list */}
          <div
            className={`${
              selectedFriend ? "hidden md:flex" : "flex"
            } w-full md:w-72 shrink-0 border-r border-dashed border-zinc-200 dark:border-zinc-800 flex-col`}
          >
            <div className="px-4 py-3 border-b border-dashed border-zinc-200 dark:border-zinc-800 space-y-2">
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-neo-muted" />
                <span className="text-xs font-semibold text-neo-secondary tracking-wide uppercase">
                  Friends
                </span>
              </div>
              {friends.length > 0 && (
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-neo-muted" />
                  <input
                    type="text"
                    value={friendFilter}
                    onChange={(e) => setFriendFilter(e.target.value)}
                    placeholder="Filter friends..."
                    className="w-full pl-7 pr-2.5 py-1 text-xs neo-input text-neo-primary"
                  />
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto">
              {friendsLoading ? (
                <div className="space-y-2 p-3">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 p-2 rounded-lg"
                    >
                      <div className="w-8 h-8 skeleton rounded-full" />
                      <div className="h-3 w-24 skeleton rounded" />
                    </div>
                  ))}
                </div>
              ) : friends.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8">
                  <Users className="h-8 w-8 text-neo-muted mb-2 opacity-40" />
                  <p className="text-xs text-neo-muted">No friends yet</p>
                  <Link
                    to="/friends"
                    className="text-xs text-violet-600 dark:text-violet-400 mt-2 hover:underline"
                  >
                    Find friends
                  </Link>
                </div>
              ) : filteredFriends.length === 0 ? (
                <p className="text-xs text-neo-muted text-center py-6">
                  No friends match &quot;{friendFilter}&quot;
                </p>
              ) : (
                <div className="p-2 space-y-0.5">
                  {filteredFriends.map((friend) => {
                    const isSelected = selectedFriend?._id === friend._id;
                    const isOnline = onlineFriendIds.has(friend._id);
                    const unreadCount = unreadByFriend[friend._id] || 0;
                    const snippet = friend.lastMessage?.content || "";
                    return (
                      <button
                        key={friend._id}
                        onClick={() => setSelectedFriend(friend)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-left transition-all ${
                          isSelected
                            ? "bg-zinc-100 dark:bg-zinc-900 neo-border"
                            : "hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative shrink-0">
                            <UserAvatar
                              username={friend.username}
                              avatar={friend.avatar}
                              size="sm"
                            />
                            {isOnline && (
                              <span
                                title="Online"
                                className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-background"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p
                              className={`text-sm truncate ${
                                isSelected || unreadCount > 0
                                  ? "font-semibold text-neo-primary"
                                  : "text-neo-secondary"
                              }`}
                            >
                              @{friend.username}
                            </p>
                            {snippet && (
                              <p className="text-[11px] text-neo-muted truncate">
                                {friend.lastMessage?.sender === user._id
                                  ? `You: ${snippet}`
                                  : snippet}
                              </p>
                            )}
                          </div>
                        </div>
                        {unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-violet-600 text-white text-[10px] font-semibold shrink-0">
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Main: chat panel */}
          <div
            className={`${
              selectedFriend ? "flex" : "hidden md:flex"
            } flex-1 flex-col min-w-0`}
          >
            {!selectedFriend ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
                <MessageSquare className="h-12 w-12 text-neo-muted mb-3 opacity-30" />
                <p className="text-neo-muted text-sm font-medium">
                  Select a friend to start chatting
                </p>
                <p className="text-xs text-neo-muted mt-1 opacity-70">
                  Real-time messages between friends
                </p>
              </div>
            ) : (
              <>
                <div className="px-5 py-3 border-b border-dashed border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Back to friends list"
                      className="md:hidden p-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded"
                      onClick={() => setSelectedFriend(null)}
                    >
                      <ArrowLeft className="h-4 w-4 text-neo-muted" />
                    </button>
                    <div className="relative">
                      <UserAvatar
                        username={selectedFriend.username}
                        avatar={selectedFriend.avatar}
                        size="md"
                      />
                      {isSelectedOnline && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-background" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-neo-primary">
                        @{selectedFriend.username}
                      </p>
                      <p className="text-xs text-neo-muted">
                        {friendTyping
                          ? "typing..."
                          : isSelectedOnline
                          ? "online"
                          : "offline"}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/profile/${selectedFriend._id}`}
                    className="text-xs text-neo-muted hover:text-neo-secondary transition-colors underline"
                  >
                    View profile
                  </Link>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                  {messagesLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className={`flex ${
                            i % 2 === 0 ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div className="h-9 w-48 skeleton rounded-2xl" />
                        </div>
                      ))}
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center h-full pt-16">
                      <p className="text-xs text-neo-muted">
                        No messages yet. Say hello! 👋
                      </p>
                    </div>
                  ) : (
                    messages.map((msg, idx) => {
                      const isOwn =
                        msg.sender === user._id ||
                        msg.sender?._id === user._id;
                      const isLastOwn =
                        isOwn &&
                        idx ===
                          messages.findLastIndex(
                            (m) => (m.sender?._id || m.sender) === user._id
                          );
                      return (
                        <div
                          key={msg._id}
                          className={`flex items-end gap-2 ${
                            isOwn ? "justify-end" : "justify-start"
                          }`}
                        >
                          {!isOwn && (
                            <UserAvatar
                              username={selectedFriend.username}
                              avatar={selectedFriend.avatar}
                              size="sm"
                            />
                          )}
                          <div
                            className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words ${
                              isOwn
                                ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-br-md"
                                : "neo-card-dot text-neo-primary rounded-bl-md"
                            }`}
                          >
                            <p>{msg.content}</p>
                            <p
                              className={`text-[10px] mt-1 ${
                                isOwn
                                  ? "text-zinc-400 dark:text-zinc-600"
                                  : "text-neo-muted"
                              }`}
                            >
                              {msg.createdAt
                                ? formatDistanceToNow(new Date(msg.createdAt), {
                                    addSuffix: true,
                                  })
                                : ""}
                              {isLastOwn && msg.readAt ? " · Seen" : ""}
                            </p>
                          </div>
                          {isOwn && (
                            <UserAvatar
                              username={user.username}
                              avatar={user.avatar}
                              size="sm"
                            />
                          )}
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                <form
                  onSubmit={handleSend}
                  className="px-4 sm:px-5 py-3.5 border-t border-dashed border-zinc-200 dark:border-zinc-800 flex gap-3 items-center"
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={newMessage}
                    onChange={handleInputChange}
                    placeholder={`Message @${selectedFriend.username}...`}
                    className="flex-1 neo-input px-4 py-2 text-sm text-neo-primary"
                    disabled={isSending}
                    maxLength={1000}
                  />
                  <Button
                    type="submit"
                    disabled={isSending || !newMessage.trim()}
                    className="h-9 px-4 btn-glass-mono gap-2 shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span className="text-xs">Send</span>
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
