import { useState, useMemo } from "react";
import {
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  Send,
  Sparkles,
  AlertCircle,
  Check,
  Clock,
  TrendingUp,
} from "lucide-react";

const MAX_CHARS = 280;

const PROMPT_CHIPS = [
  {
    id: "coffee",
    label: "Coffee take",
    text: "iced coffee is just coffee that respects your morning schedule.",
  },
  {
    id: "weekend",
    label: "Weekend mood",
    text: "canceling weekend plans to sit on the couch with snacks is peak self-care.",
  },
  {
    id: "brain",
    label: "3am thought",
    text: "why do all my best ideas show up when my phone is at 2% across the room",
  },
];

const INITIAL_FEED = [
  {
    id: "w-1",
    username: "mia_makes_tea",
    badgeColor: "var(--coral)",
    timeLabel: "2m ago",
    order: 3,
    content:
      "just microwaved leftover tea and honestly? i am become chaos, destroyer of etiquette.",
    likes: 14,
    dislikes: 1,
    userVote: null,
    replies: [
      {
        id: "r-1",
        username: "nafeesa",
        text: "literally calling the kettle police rn",
      },
      {
        id: "r-2",
        username: "mia_makes_tea",
        text: "tell them i regret nothing",
      },
    ],
  },
  {
    id: "w-2",
    username: "rafi",
    badgeColor: "var(--sky)",
    timeLabel: "9m ago",
    order: 2,
    content:
      "said i'd read one chapter before bed and suddenly it's 2:14am. classic.",
    likes: 21,
    dislikes: 0,
    userVote: "up",
    replies: [
      {
        id: "r-3",
        username: "samir",
        text: "every single time without fail",
      },
    ],
  },
  {
    id: "w-3",
    username: "nafeesa",
    badgeColor: "var(--mint)",
    timeLabel: "18m ago",
    order: 1,
    content:
      "whisp is the only feed today where nobody tried to sell me a morning routine.",
    likes: 11,
    dislikes: 1,
    userVote: null,
    replies: [],
  },
];

function computePoints(item) {
  return item.likes - item.dislikes;
}

function formatPoints(points) {
  if (points > 0) return `+${points}`;
  return String(points);
}

export default function CirclePlayground() {
  const [draft, setDraft] = useState(PROMPT_CHIPS[0].text);
  const [feed, setFeed] = useState(INITIAL_FEED);
  const [sortBy, setSortBy] = useState("new");
  const [expandedIds, setExpandedIds] = useState(() => new Set(["w-1"]));
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [nextOrder, setNextOrder] = useState(4);

  const remaining = MAX_CHARS - draft.length;
  const isEmpty = draft.trim().length === 0;
  const isOverLimit = remaining < 0;

  const sortedFeed = useMemo(() => {
    const items = [...feed];
    if (sortBy === "top") {
      items.sort((a, b) => computePoints(b) - computePoints(a) || b.order - a.order);
    } else {
      items.sort((a, b) => b.order - a.order);
    }
    return items;
  }, [feed, sortBy]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = draft.trim();

    if (!cleaned) {
      setErrorMessage("Write a short thought before posting.");
      setStatusMessage("");
      return;
    }

    if (cleaned.length > MAX_CHARS) {
      setErrorMessage(`Trim ${cleaned.length - MAX_CHARS} characters to fit 280.`);
      setStatusMessage("");
      return;
    }

    const newItem = {
      id: `w-user-${nextOrder}`,
      username: "you",
      badgeColor: "var(--butter)",
      timeLabel: "just now",
      order: nextOrder,
      content: cleaned,
      likes: 1,
      dislikes: 0,
      userVote: "up",
      replies: [],
    };

    setFeed((prev) => [newItem, ...prev]);
    setNextOrder((n) => n + 1);
    setDraft("");
    setErrorMessage("");
    setStatusMessage("Posted to your preview circle.");
  };

  const handleVote = (id, direction) => {
    setFeed((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const wasUp = item.userVote === "up";
        const wasDown = item.userVote === "down";

        let likes = item.likes;
        let dislikes = item.dislikes;
        let userVote = direction;

        if (direction === "up") {
          if (wasUp) {
            likes -= 1;
            userVote = null;
          } else {
            likes += 1;
            if (wasDown) dislikes -= 1;
          }
        } else {
          if (wasDown) {
            dislikes -= 1;
            userVote = null;
          } else {
            dislikes += 1;
            if (wasUp) likes -= 1;
          }
        }

        return { ...item, likes, dislikes, userVote };
      })
    );
  };

  const toggleReplies = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div className="playground-grid">
      {/* Left: sticky tactile composer */}
      <div className="playground-composer-col">
        <div className="kicker-tag kicker-sky">02 · TRY IT OUT</div>
        <h2 className="sec-title text-ink">Test out your circle</h2>
        <p className="sec-body text-ink-soft">
          Pick a prompt or write a quick thought. Hit{" "}
          <strong>Whisp it</strong> and watch it land right in your
          friends&apos; feed.
        </p>

        <div className="prompt-chip-row" role="group" aria-label="Sample whisper prompts">
          {PROMPT_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className="prompt-chip"
              onClick={() => {
                setDraft(chip.text);
                setErrorMessage("");
                setStatusMessage("");
              }}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>{chip.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="brutal-composer" noValidate>
          <div className="composer-head">
            <div className="composer-user">
              <span className="mini-avatar" aria-hidden="true">
                Y
              </span>
              <div>
                <div className="mono-handle">@you</div>
                <div className="mono-sub">circle preview · text only</div>
              </div>
            </div>
            <span className="stamp-pill">TEXT ONLY</span>
          </div>

          <label htmlFor="demo-whisp-input" className="visually-hidden">
            Write a short preview whisper
          </label>
          <textarea
            id="demo-whisp-input"
            className="composer-textarea"
            rows={4}
            maxLength={MAX_CHARS}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (errorMessage) setErrorMessage("");
            }}
            placeholder="Share a short thought with your circle..."
            aria-describedby="demo-char-count"
          />

          <div className="composer-foot">
            <span
              id="demo-char-count"
              className={`char-pill ${
                isOverLimit
                  ? "is-danger"
                  : remaining <= 30
                  ? "is-warn"
                  : ""
              }`}
            >
              {remaining} left
            </span>

            <button
              type="submit"
              className="brutal-btn btn-mint"
              disabled={isEmpty || isOverLimit}
            >
              <Send size={15} aria-hidden="true" />
              <span>Whisp it</span>
            </button>
          </div>

          <div aria-live="polite" className="composer-feedback-slot">
            {errorMessage && (
              <p className="feedback-pill is-error" role="alert">
                <AlertCircle size={15} aria-hidden="true" />
                <span>{errorMessage}</span>
              </p>
            )}
            {statusMessage && (
              <p className="feedback-pill is-ok">
                <Check size={15} aria-hidden="true" />
                <span>{statusMessage}</span>
              </p>
            )}
          </div>
        </form>
      </div>

      {/* Right: live friends feed */}
      <div className="playground-feed-col">
        <div className="feed-toolbar">
          <span className="feed-label">
            FRIEND CIRCLE ({sortedFeed.length})
          </span>
          <div className="sort-group" role="group" aria-label="Sort preview whispers">
            <button
              type="button"
              className={`sort-tab ${sortBy === "new" ? "is-active" : ""}`}
              aria-pressed={sortBy === "new"}
              onClick={() => setSortBy("new")}
            >
              <Clock size={14} aria-hidden="true" />
              <span>New</span>
            </button>
            <button
              type="button"
              className={`sort-tab ${sortBy === "top" ? "is-active" : ""}`}
              aria-pressed={sortBy === "top"}
              onClick={() => setSortBy("top")}
            >
              <TrendingUp size={14} aria-hidden="true" />
              <span>Top</span>
            </button>
          </div>
        </div>

        <ul className="playground-feed-list">
          {sortedFeed.map((item) => {
            const points = computePoints(item);
            const isExpanded = expandedIds.has(item.id);
            const replyCount = item.replies.length;

            return (
              <li key={item.id} className="whisp-card">
                <div className="whisp-card-head">
                  <div className="whisp-author">
                    <span
                      className="whisp-dot"
                      style={{ background: item.badgeColor }}
                      aria-hidden="true"
                    />
                    <span className="mono-handle">@{item.username}</span>
                  </div>
                  <span className="mono-sub">{item.timeLabel}</span>
                </div>

                <p className="whisp-card-text">{item.content}</p>

                <div className="whisp-card-actions">
                  <button
                    type="button"
                    className={`vote-btn ${
                      item.userVote === "up" ? "is-up" : ""
                    }`}
                    aria-pressed={item.userVote === "up"}
                    aria-label={`Upvote @${item.username}'s whisper (${item.likes} likes)`}
                    onClick={() => handleVote(item.id, "up")}
                  >
                    <ThumbsUp size={14} aria-hidden="true" />
                    <span>{item.likes}</span>
                  </button>

                  <button
                    type="button"
                    className={`vote-btn ${
                      item.userVote === "down" ? "is-down" : ""
                    }`}
                    aria-pressed={item.userVote === "down"}
                    aria-label={`Downvote @${item.username}'s whisper (${item.dislikes} dislikes)`}
                    onClick={() => handleVote(item.id, "down")}
                  >
                    <ThumbsDown size={14} aria-hidden="true" />
                    <span>{item.dislikes}</span>
                  </button>

                  <span
                    className={`points-pill ${
                      points > 0 ? "is-pos" : points < 0 ? "is-neg" : ""
                    }`}
                  >
                    {formatPoints(points)} pts
                  </span>

                  <button
                    type="button"
                    className="reply-toggle-btn"
                    aria-expanded={isExpanded}
                    aria-label={`Toggle replies for @${item.username}'s whisper (${replyCount})`}
                    onClick={() => toggleReplies(item.id)}
                  >
                    <MessageCircle size={14} aria-hidden="true" />
                    <span>{replyCount}</span>
                  </button>
                </div>

                {isExpanded && (
                  <div className="whisp-replies">
                    {replyCount === 0 ? (
                      <p className="reply-empty">
                        No replies yet — your circle is weirdly quiet.
                      </p>
                    ) : (
                      <ul className="reply-list">
                        {item.replies.map((reply) => (
                          <li key={reply.id} className="reply-item">
                            <span className="mono-handle">@{reply.username}:</span>{" "}
                            <span>{reply.text}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
