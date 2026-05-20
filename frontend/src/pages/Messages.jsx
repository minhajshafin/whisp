import { useState, useEffect, useContext, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { AuthContext } from "@/context/AuthContext";
import { getFriends } from "@/api/friendAPI";
import { getConversation, sendMessage } from "@/api/messageAPI";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Send, MessageSquare, Users, ArrowLeft } from "lucide-react";

export default function Messages() {
  const { friendId: paramFriendId } = useParams();
  const { user } = useContext(AuthContext);

  const [friends, setFriends] = useState([]);
  const [friendsLoading, setFriendsLoading] = useState(true);

  const [selectedFriend, setSelectedFriend] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);

  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  // ── Load friends list ────────────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const res = await getFriends();
        setFriends(res.data);
        // Auto-select from URL param
        if (paramFriendId) {
          const match = res.data.find((f) => f._id === paramFriendId);
          if (match) setSelectedFriend(match);
        }
      } catch (err) {
        console.error("Failed to load friends:", err);
      } finally {
        setFriendsLoading(false);
      }
    };
    load();
  }, [paramFriendId]);

  // ── Load conversation when friend changes ────────────────────────────────────
  useEffect(() => {
    if (!selectedFriend) return;
    const load = async () => {
      setMessagesLoading(true);
      try {
        const res = await getConversation(selectedFriend._id);
        setMessages(res.data);
      } catch (err) {
        console.error("Failed to load messages:", err);
      } finally {
        setMessagesLoading(false);
      }
    };
    load();
    inputRef.current?.focus();
  }, [selectedFriend]);

  // ── Auto-scroll to bottom on new messages ───────────────────────────────────
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Send message ─────────────────────────────────────────────────────────────
  const handleSend = async (e) => {
    e.preventDefault();
    const text = newMessage.trim();
    if (!text || !selectedFriend || isSending) return;
    setIsSending(true);
    try {
      const res = await sendMessage(selectedFriend._id, text);
      setMessages((prev) => [...prev, res.data]);
      setNewMessage("");
    } catch (err) {
      console.error("Failed to send message:", err);
    } finally {
      setIsSending(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────────

  const Avatar = ({ username, size = "md" }) => {
    const cls =
      size === "sm"
        ? "w-7 h-7 text-xs"
        : size === "lg"
        ? "w-10 h-10 text-sm"
        : "w-8 h-8 text-sm";
    return (
      <div
        className={`${cls} rounded-full bg-gradient-to-br from-violet-100 to-purple-100 dark:from-violet-950 dark:to-purple-950 flex items-center justify-center text-violet-700 dark:text-violet-300 font-medium ring-1 ring-violet-200 dark:ring-violet-800 flex-shrink-0`}
      >
        {username?.[0]?.toUpperCase() || "?"}
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="flex items-center gap-3 mb-6 animate-slide-up">
        <h1 className="text-2xl font-semibold text-neo-primary">Messages</h1>
        <span className="text-xl opacity-40">💬</span>
      </div>

      <div
        className="neo-card-dot overflow-hidden animate-slide-up stagger-1"
        style={{ height: "calc(100vh - 180px)", minHeight: "480px" }}
      >
        <div className="flex h-full">
          {/* ── Sidebar: friends list ── */}
          <div className="w-64 flex-shrink-0 border-r border-dashed border-zinc-200 dark:border-zinc-800 flex flex-col">
            <div className="px-4 py-3 border-b border-dashed border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-neo-muted" />
                <span className="text-xs font-semibold text-neo-secondary tracking-wide uppercase">
                  Friends
                </span>
              </div>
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
              ) : (
                <div className="p-2 space-y-0.5">
                  {friends.map((friend) => {
                    const isSelected = selectedFriend?._id === friend._id;
                    return (
                      <button
                        key={friend._id}
                        onClick={() => setSelectedFriend(friend)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
                          isSelected
                            ? "bg-zinc-100 dark:bg-zinc-900 neo-border"
                            : "hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                        }`}
                      >
                        <Avatar username={friend.username} size="sm" />
                        <span
                          className={`text-sm truncate ${
                            isSelected
                              ? "font-semibold text-neo-primary"
                              : "text-neo-secondary"
                          }`}
                        >
                          @{friend.username}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ── Main: chat panel ── */}
          <div className="flex-1 flex flex-col min-w-0">
            {!selectedFriend ? (
              /* Empty state */
              <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
                <MessageSquare className="h-12 w-12 text-neo-muted mb-3 opacity-30" />
                <p className="text-neo-muted text-sm font-medium">
                  Select a friend to start chatting
                </p>
                <p className="text-xs text-neo-muted mt-1 opacity-70">
                  Only friends can message each other
                </p>
              </div>
            ) : (
              <>
                {/* Chat header */}
                <div className="px-5 py-3 border-b border-dashed border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
                  <button
                    className="md:hidden p-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded"
                    onClick={() => setSelectedFriend(null)}
                  >
                    <ArrowLeft className="h-4 w-4 text-neo-muted" />
                  </button>
                  <Avatar username={selectedFriend.username} size="md" />
                  <div>
                    <p className="text-sm font-semibold text-neo-primary">
                      @{selectedFriend.username}
                    </p>
                    <Link
                      to={`/profile/${selectedFriend._id}`}
                      className="text-xs text-neo-muted hover:text-neo-secondary transition-colors"
                    >
                      View profile
                    </Link>
                  </div>
                </div>

                {/* Messages area */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                  {messagesLoading ? (
                    <div className="space-y-3">
                      {[1, 2, 3].map((i) => (
                        <div
                          key={i}
                          className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}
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
                    messages.map((msg) => {
                      const isOwn =
                        msg.sender === user._id ||
                        msg.sender?._id === user._id;
                      return (
                        <div
                          key={msg._id}
                          className={`flex items-end gap-2 ${isOwn ? "justify-end" : "justify-start"}`}
                        >
                          {!isOwn && (
                            <Avatar username={selectedFriend.username} size="sm" />
                          )}
                          <div
                            className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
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
                            </p>
                          </div>
                          {isOwn && <Avatar username={user.username} size="sm" />}
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Message input */}
                <form
                  onSubmit={handleSend}
                  className="px-5 py-4 border-t border-dashed border-zinc-200 dark:border-zinc-800 flex gap-3 items-center"
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={`Message @${selectedFriend.username}...`}
                    className="flex-1 neo-input px-4 py-2 text-sm text-neo-primary"
                    disabled={isSending}
                    maxLength={1000}
                  />
                  <Button
                    type="submit"
                    disabled={isSending || !newMessage.trim()}
                    className="h-9 px-4 btn-glass-mono gap-2 flex-shrink-0"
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
