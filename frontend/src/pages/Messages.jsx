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
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Send,
  MessageSquare,
  Users,
  ArrowLeft,
  Search,
  CheckCheck,
} from "lucide-react";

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
    <div className="max-w-5xl mx-auto py-4">
      <div className="flex items-center gap-3 mb-5 animate-slide-up flex-wrap">
        <h1 className="font-display text-3xl font-extrabold text-foreground">
          Messages
        </h1>
        <span className="nb-pill px-3 py-1 text-xs bg-[var(--nb-mint)]">
          LIVE 1:1
        </span>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div
        className="nb-card-sky overflow-hidden animate-slide-up stagger-1"
        style={{ height: "calc(100vh - 200px)", minHeight: "460px" }}
      >
        <div className="flex h-full">
          {/* Sidebar: friends list */}
          <div
            className={`${
              selectedFriend ? "hidden md:flex" : "flex"
            } w-full md:w-72 shrink-0 border-r-[2.5px] border-[var(--nb-border-color)] flex-col bg-secondary/40`}
          >
            <div className="px-4 py-3 border-b-[2.5px] border-[var(--nb-border-color)] space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="nb-pill px-2.5 py-0.5 text-[10px] bg-[var(--nb-lavender)]">
                  <Users className="h-3 w-3" />
                  FRIENDS
                </span>
              </div>
              {friends.length > 0 && (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    type="text"
                    value={friendFilter}
                    onChange={(e) => setFriendFilter(e.target.value)}
                    placeholder="Filter friends..."
                    className="h-8 pl-8 pr-3 text-xs"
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
                      className="flex items-center gap-3 p-2 rounded-xl"
                    >
                      <div className="w-8 h-8 nb-skeleton rounded-full" />
                      <div className="h-3 w-24 nb-skeleton" />
                    </div>
                  ))}
                </div>
              ) : friends.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center px-4 py-8 space-y-2">
                  <Users className="h-8 w-8 text-muted-foreground" />
                  <p className="text-xs font-mono-label text-muted-foreground">
                    No friends yet
                  </p>
                  <Button asChild size="sm" variant="secondary">
                    <Link to="/friends">Find friends</Link>
                  </Button>
                </div>
              ) : filteredFriends.length === 0 ? (
                <p className="text-xs font-mono-label text-muted-foreground text-center py-6">
                  No friends match &quot;{friendFilter}&quot;
                </p>
              ) : (
                <div className="p-2.5 space-y-1.5">
                  {filteredFriends.map((friend) => {
                    const isSelected = selectedFriend?._id === friend._id;
                    const isOnline = onlineFriendIds.has(friend._id);
                    const unreadCount = unreadByFriend[friend._id] || 0;
                    const snippet = friend.lastMessage?.content || "";
                    return (
                      <button
                        key={friend._id}
                        type="button"
                        onClick={() => setSelectedFriend(friend)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[var(--nb-butter)] text-[var(--nb-ink)] border-[var(--nb-ink)] shadow-[3px_3px_0_var(--nb-ink)]"
                            : "bg-card border-transparent hover:border-[var(--nb-border-color)] hover:bg-[var(--nb-mint)]/25"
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
                                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[var(--nb-mint)] border-2 border-[var(--nb-ink)]"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-mono-label font-bold truncate">
                              @{friend.username}
                            </p>
                            {snippet && (
                              <p
                                className={`text-[11px] truncate ${
                                  isSelected
                                    ? "text-[var(--nb-ink)]/80"
                                    : "text-muted-foreground"
                                }`}
                              >
                                {friend.lastMessage?.sender === user._id
                                  ? `You: ${snippet}`
                                  : snippet}
                              </p>
                            )}
                          </div>
                        </div>
                        {unreadCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-[var(--nb-coral)] text-[var(--nb-ink)] border border-[var(--nb-ink)] text-[10px] font-mono-label font-bold shrink-0">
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
            } flex-1 flex-col min-w-0 bg-card`}
          >
            {!selectedFriend ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-8 space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-[var(--nb-butter)] text-[var(--nb-ink)] border-2 border-[var(--nb-ink)] shadow-[4px_4px_0_var(--nb-ink)] flex items-center justify-center">
                  <MessageSquare className="h-6 w-6" />
                </div>
                <p className="font-display text-lg font-extrabold text-foreground">
                  Select a friend to start chatting
                </p>
                <p className="text-xs font-mono-label text-muted-foreground">
                  Real-time messages between friends
                </p>
              </div>
            ) : (
              <>
                <div className="px-5 py-3 border-b-[2.5px] border-[var(--nb-border-color)] bg-[var(--nb-ink)] text-[var(--nb-cream)] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      aria-label="Back to friends list"
                      className="md:hidden p-1.5 rounded-lg bg-[var(--nb-butter)] text-[var(--nb-ink)] border border-[var(--nb-ink)] cursor-pointer"
                      onClick={() => setSelectedFriend(null)}
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="relative shrink-0">
                      <UserAvatar
                        username={selectedFriend.username}
                        avatar={selectedFriend.avatar}
                        size="md"
                      />
                      {isSelectedOnline && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[var(--nb-mint)] border-2 border-[var(--nb-ink)]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-mono-label font-bold truncate">
                        @{selectedFriend.username}
                      </p>
                      <span
                        className={`inline-block mt-0.5 px-2 py-0.2 rounded-full text-[10px] font-mono-label font-bold ${
                          friendTyping
                            ? "bg-[var(--nb-butter)] text-[var(--nb-ink)]"
                            : isSelectedOnline
                            ? "bg-[var(--nb-mint)] text-[var(--nb-ink)]"
                            : "bg-white/15 text-[var(--nb-cream)]"
                        }`}
                      >
                        {friendTyping
                          ? "TYPING..."
                          : isSelectedOnline
                          ? "ONLINE NOW"
                          : "OFFLINE"}
                      </span>
                    </div>
                  </div>
                  <Link
                    to={`/profile/${selectedFriend._id}`}
                    className="px-3 py-1 rounded-full bg-[var(--nb-sky)] text-[var(--nb-ink)] border-2 border-[var(--nb-cream)] text-xs font-mono-label font-bold hover:-translate-y-px transition-transform shrink-0"
                  >
                    Profile
                  </Link>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
                  {messagesLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className={`flex ${
                            i % 2 === 0 ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div className="h-10 w-48 nb-skeleton rounded-2xl" />
                        </div>
                      ))}
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center h-full pt-12">
                      <p className="nb-pill px-4 py-1.5 text-xs bg-[var(--nb-butter)]">
                        No messages yet — say hello!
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
                          className={`flex items-end gap-2.5 ${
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
                            className={`max-w-[75%] px-4 py-2.5 rounded-2xl border-2 text-sm leading-relaxed break-words ${
                              isOwn
                                ? "bg-[var(--nb-butter)] text-[var(--nb-ink)] border-[var(--nb-ink)] shadow-[4px_4px_0_var(--nb-mint)] rounded-br-sm"
                                : "bg-secondary text-secondary-foreground border-[var(--nb-border-color)] shadow-[4px_4px_0_var(--nb-coral)] rounded-bl-sm"
                            }`}
                          >
                            <p>{msg.content}</p>
                            <p
                              className={`text-[10px] font-mono-label mt-1 flex items-center gap-1 ${
                                isOwn
                                  ? "text-[var(--nb-ink)]/75"
                                  : "text-muted-foreground"
                              }`}
                            >
                              <span>
                                {msg.createdAt
                                  ? formatDistanceToNow(
                                      new Date(msg.createdAt),
                                      {
                                        addSuffix: true,
                                      }
                                    )
                                  : ""}
                              </span>
                              {isLastOwn && msg.readAt && (
                                <span className="inline-flex items-center gap-0.5 font-bold">
                                  · <CheckCheck className="h-3 w-3" /> Seen
                                </span>
                              )}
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
                  className="px-4 sm:px-5 py-3.5 border-t-[2.5px] border-[var(--nb-border-color)] flex gap-2.5 items-center bg-secondary/40"
                >
                  <Input
                    ref={inputRef}
                    type="text"
                    value={newMessage}
                    onChange={handleInputChange}
                    placeholder={`Message @${selectedFriend.username}...`}
                    className="flex-1"
                    disabled={isSending}
                    maxLength={1000}
                  />
                  <Button
                    type="submit"
                    disabled={isSending || !newMessage.trim()}
                    className="gap-2 shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send</span>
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
