import { useState, useEffect, useCallback, useRef } from "react";
import { chatApi } from "../services/chatApi.js";
import { getEcho } from "../lib/echo.js";
import { appStore, emitStoreChange } from "../store/appStore.js";

export function useChat(currentUser) {
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveIdState] = useState(() => {
    const saved = sessionStorage.getItem("tms_active_chat_id");
    return saved ? Number(saved) : null;
  });
  const setActiveId = useCallback(id => {
    setActiveIdState(id);
    if (id) sessionStorage.setItem("tms_active_chat_id", String(id));
    else sessionStorage.removeItem("tms_active_chat_id");
  }, []);
  const [messages, setMessages] = useState([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());
  const channelRef = useRef(null);
  const typingTimersRef = useRef({});
  const didInitRef = useRef(false);

  const refreshConversations = useCallback(async () => {
    try {
      const list = await chatApi.listConversations();
      setConversations(list);
    } catch {
      // Handled gracefully
    } finally {
      setLoadingConvs(false);
    }
  }, []);

  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  // Sync total unread count to appStore for sidebar badge
  useEffect(() => {
    const total = conversations.reduce((sum, c) => sum + (c.unread_count || 0), 0);
    if (appStore.chatUnreadCount !== total) {
      appStore.chatUnreadCount = total;
      emitStoreChange();
    }
  }, [conversations]);

  // Live online presence via Pusher presence-workspace
  useEffect(() => {
    const echo = getEcho();
    if (!echo || !currentUser?.id) return;
    const ch = echo.join("workspace");
    ch.here(users => {
      setOnlineUserIds(new Set(users.map(u => Number(u.id))));
    });
    ch.joining(user => {
      setOnlineUserIds(prev => new Set([...prev, Number(user.id)]));
    });
    ch.leaving(user => {
      setOnlineUserIds(prev => {
        const next = new Set(prev);
        next.delete(Number(user.id));
        return next;
      });
    });
    return () => {
      echo.leave("workspace");
    };
  }, [currentUser?.id]);

  // Load messages when activeId changes
  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    setLoadingMsgs(true);
    chatApi.getMessages(activeId)
      .then(res => {
        if (cancelled) return;
        setMessages(res.data || []);
        setConversations(prev =>
          prev.map(c => (c.id === activeId ? { ...c, unread_count: 0 } : c))
        );
      })
      .finally(() => {
        if (!cancelled) setLoadingMsgs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeId]);

  // Subscribe to private-user.{id}
  useEffect(() => {
    const echo = getEcho();
    const uid = currentUser?.id;
    if (!echo || !uid) return;

    const userChannel = echo.private(`user.${uid}`);
    userChannel.listen("ConversationCreated", e => {
      if (!e?.conversation) return;
      setConversations(prev =>
        prev.some(c => c.id === e.conversation.id) ? prev : [e.conversation, ...prev]
      );
    });
    userChannel.listen("MessageSent", e => {
      if (!e?.message) return;
      setConversations(prev => {
        if (!prev.some(c => c.id === e.conversation_id)) {
          refreshConversations();
          return prev;
        }
        return prev.map(c =>
          c.id === e.conversation_id
            ? {
                ...c,
                latest_message: e.message,
                last_message_at: e.message.created_at,
                unread_count: e.conversation_id === activeId ? 0 : (c.unread_count || 0) + 1
              }
            : c
        );
      });
    });

    return () => {
      userChannel.stopListening("ConversationCreated");
      userChannel.stopListening("MessageSent");
    };
  }, [currentUser?.id, activeId]);

  // Subscribe to private-conversation.{activeId}
  useEffect(() => {
    const echo = getEcho();
    if (!echo || !activeId) return;

    const ch = echo.private(`conversation.${activeId}`);
    channelRef.current = ch;

    ch.listen("MessageSent", e => {
      if (!e?.message) return;
      setMessages(prev => (prev.some(m => m.id === e.message.id) ? prev : [...prev, e.message]));
      if (e.message.sender_id !== currentUser?.id) {
        chatApi.markRead(activeId).catch(() => {});
      }
    });

    ch.listen("MessageUpdated", e => {
      if (!e?.message) return;
      setMessages(prev => prev.map(m => (m.id === e.message.id ? e.message : m)));
    });

    ch.listen("MessageDeleted", e => {
      if (!e?.message_id) return;
      setMessages(prev =>
        prev.map(m =>
          m.id === e.message_id
            ? { ...m, body: "This message was deleted", attachment_path: null, attachment_url: null }
            : m
        )
      );
    });

    ch.listen("ConversationRead", e => {
      if (!e?.user_id || !e?.last_read_at) return;
      setConversations(prev =>
        prev.map(c =>
          c.id === e.conversation_id
            ? {
                ...c,
                participants: (c.participants || []).map(p =>
                  Number(p.id) === Number(e.user_id) ? { ...p, last_read_at: e.last_read_at } : p
                )
              }
            : c
        )
      );
    });

    ch.listen("GroupMembersUpdated", e => {
      if (!e?.participants) return;
      setConversations(prev =>
        prev.map(c => (c.id === e.conversation_id ? { ...c, participants: e.participants } : c))
      );
    });

    ch.listenForWhisper("typing", payload => {
      if (!payload?.id || payload.id === currentUser?.id) return;
      setTypingUsers(prev => ({ ...prev, [payload.id]: payload.name }));
      clearTimeout(typingTimersRef.current[payload.id]);
      typingTimersRef.current[payload.id] = setTimeout(() => {
        setTypingUsers(prev => {
          const next = { ...prev };
          delete next[payload.id];
          return next;
        });
      }, 2500);
    });

    return () => {
      channelRef.current = null;
      echo.leave(`conversation.${activeId}`);
    };
  }, [activeId, currentUser?.id]);

  const sendMessage = async (body, attachment = null, replyTo = null, mentionedUserIds = []) => {
    if (!activeId || (!body?.trim() && !attachment)) return;
    const tempId = `temp-${Date.now()}`;
    if (!attachment) {
      const optimistic = {
        id: tempId,
        conversation_id: activeId,
        sender_id: currentUser?.id,
        sender_name: currentUser?.name || "You",
        reply_to: replyTo ? { id: replyTo.id, sender_name: replyTo.sender_name, body: replyTo.body } : null,
        body: body?.trim() || null,
        created_at: new Date().toISOString(),
        optimistic: true
      };
      setMessages(prev => [...prev, optimistic]);
    }
    try {
      const saved = await chatApi.sendMessage(activeId, { body: body?.trim(), attachment, replyToId: replyTo?.id, mentionedUserIds });
      setMessages(prev => {
        const withoutTemp = prev.filter(m => m.id !== tempId);
        const next = withoutTemp.some(m => m.id === saved.id)
          ? withoutTemp.map(m => (m.id === saved.id ? saved : m))
          : [...withoutTemp, saved];
        return [...next].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      });
      if (attachment) {
        const convIdSnapshot = activeId;
        setTimeout(() => {
          chatApi.getMessages(convIdSnapshot, 1).then(res => {
            const list = res?.data || [];
            setMessages(prev => (prev.length <= list.length ? list : prev));
          }).catch(() => {});
        }, 1200);
      }
      setConversations(prev =>
        prev.map(c =>
          c.id === activeId
            ? { ...c, latest_message: saved, last_message_at: saved.created_at }
            : c
        )
      );
    } catch {
      setMessages(prev => prev.filter(m => m.id !== tempId));
    }
  };

  const emitTyping = () => {
    if (!channelRef.current || !currentUser?.id) return;
    try {
      channelRef.current.whisper("typing", { id: currentUser.id, name: currentUser.name });
    } catch {
      // Client events require subscription
    }
  };

  const deleteMessage = async msgId => {
    if (!activeId || !msgId) return;
    setMessages(prev =>
      prev.map(m =>
        m.id === msgId
          ? { ...m, body: "This message was deleted", attachment_path: null, attachment_url: null }
          : m
      )
    );
    try {
      await chatApi.deleteMessage(activeId, msgId);
    } catch {
      // Ignore if already deleted
    }
  };

  const editMessage = async (msgId, body) => {
    if (!activeId || !msgId || !body?.trim()) return;
    const updated = await chatApi.updateMessage(activeId, msgId, body.trim());
    setMessages(prev => prev.map(m => (m.id === msgId ? updated : m)));
  };

  const togglePin = async msgId => {
    if (!activeId || !msgId) return;
    const updated = await chatApi.togglePin(activeId, msgId);
    setMessages(prev => prev.map(m => (m.id === msgId ? updated : m)));
  };

  const reactToMessage = async (msgId, emoji) => {
    if (!activeId || !msgId || !emoji) return;
    const updated = await chatApi.reactMessage(activeId, msgId, emoji);
    setMessages(prev => prev.map(m => (m.id === msgId ? updated : m)));
  };

  return {
    conversations,
    setConversations,
    activeId,
    setActiveId,
    messages,
    loadingConvs,
    loadingMsgs,
    typingUsers,
    onlineUserIds,
    sendMessage,
    editMessage,
    togglePin,
    reactToMessage,
    deleteMessage,
    emitTyping,
    refreshConversations
  };
}
