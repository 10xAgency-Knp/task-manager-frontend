import React, {useEffect, useMemo, useRef, useState} from "react";
import {appStore, showErrorToast, showToast} from "../store/appStore.js";
import {usePageHeader} from "../hooks/useHead.js";
import {useChat} from "../hooks/useChat.js";
import {chatApi} from "../services/chatApi.js";
import {httpClient} from "../services/httpApi.js";
import {CONFIG} from "../services/api.js";
import {getActiveUsers} from "../utils/helpers.js";
import {Icon} from "../components/Icon.jsx";
import {closeModal, ModalFrame, openModal, stackedConfirm} from "../components/Modal.jsx";
import ChatEmptyState from "../components/chatEmptyState.jsx";
import {MessagesListSkeleton, MessagesThreadSkeleton} from "../components/Skeletons.jsx";

function formatDayLabel(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    const now = new Date();
    const todayStr = now.toDateString();
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    if (d.toDateString() === todayStr) return "Today";
    if (d.toDateString() === yest.toDateString()) return "Yesterday";
    return d.toLocaleDateString([], {month: "short", day: "numeric", year: "numeric"});
}

function renderMessageBody(body, isMe) {
    if (!body) return null;
    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
    const mentionRegex = /(@[A-Za-z0-9_.-]+(?:\s+[A-Za-z0-9_.-]+)?)/g;
    const parts = String(body).split(urlRegex);
    return parts.map((part, idx) => {
        if (!part) return null;
        if (/^(https?:\/\/|www\.)/i.test(part)) {
            const href = /^https?:\/\//i.test(part) ? part : `https://${part}`;
            return (
                <a
                    key={`u-${idx}`}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                        color: isMe ? "#fff" : "#2563eb",
                        textDecoration: "underline",
                        wordBreak: "break-all"
                    }}
                >
                    {part}
                </a>
            );
        }
        const subParts = part.split(mentionRegex);
        return subParts.map((sub, sIdx) => {
            if (!sub) return null;
            if (sub.startsWith("@") && sub.length > 1) {
                return (
                    <span
                        key={`m-${idx}-${sIdx}`}
                        style={{
                            fontWeight: 600,
                            background: isMe ? "rgba(255,255,255,0.22)" : "rgba(37,99,235,0.12)",
                            color: isMe ? "#fff" : "#1d4ed8",
                            padding: "1px 4px",
                            borderRadius: 4
                        }}
                    >
                        {sub}
                    </span>
                );
            }
            return <React.Fragment key={`t-${idx}-${sIdx}`}>{sub}</React.Fragment>;
        });
    });
}

function AudioNotePlayer({src, isMe}) {
    const audioRef = useRef(null);
    const [playing, setPlaying] = useState(false);
    const [current, setCurrent] = useState(0);
    const [duration, setDuration] = useState(0);
    const bars = [35, 60, 45, 80, 55, 90, 40, 70, 85, 50, 65, 95, 45, 75, 60, 85, 40, 70, 55, 80, 50, 65, 45, 35];

    useEffect(() => {
        const el = audioRef.current;
        if (!el || !src) return;
        el.load();
        setPlaying(false);
        setCurrent(0);
        setDuration(0);
    }, [src]);

    const fmt = sec => {
        if (!Number.isFinite(sec) || sec < 0) return "0:00";
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${String(s).padStart(2, "0")}`;
    };

    const toggle = () => {
        const el = audioRef.current;
        if (!el) return;
        if (playing) {
            el.pause();
        } else {
            if (el.readyState === 0 || el.error) {
                el.load();
            }
            if (el.currentTime > 1e9 || (safeDuration > 0 && el.currentTime >= safeDuration)) {
                el.currentTime = 0;
            }
            const tryPlay = () => {
                el.play().catch(() => {});
            };
            if (el.readyState >= 2) {
                tryPlay();
            } else {
                const onCanPlay = () => {
                    el.removeEventListener("canplay", onCanPlay);
                    tryPlay();
                };
                el.addEventListener("canplay", onCanPlay);
                el.load();
            }
        }
    };

    const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
    const pct = safeDuration > 0 ? Math.min(100, (current / safeDuration) * 100) : 0;

    return (
        <div style={{display: "flex", alignItems: "center", gap: 8, width: 235, maxWidth: "100%", padding: "4px 2px"}}>
            <audio
                ref={audioRef}
                src={src}
                preload="auto"
                onLoadedMetadata={e => {
                    const el = e.currentTarget;
                    const d = el.duration;
                    if (d === Infinity) {
                        el.currentTime = 1e10;
                    } else if (Number.isFinite(d) && d > 0) {
                        setDuration(d);
                    }
                }}
                onDurationChange={e => {
                    const el = e.currentTarget;
                    const d = el.duration;
                    if (Number.isFinite(d) && d > 0) {
                        setDuration(d);
                        if (el.currentTime > 1e9) el.currentTime = 0;
                    }
                }}
                onTimeUpdate={e => {
                    const el = e.currentTarget;
                    if (el.currentTime > 1e9) {
                        el.currentTime = 0;
                        return;
                    }
                    setCurrent(el.currentTime || 0);
                }}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => {
                    setPlaying(false);
                    setCurrent(0);
                }}
            />
            <button
                type="button"
                aria-label={playing ? "Pause voice note" : "Play voice note"}
                onClick={toggle}
                style={{
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    border: "none",
                    background: isMe ? "rgba(255,255,255,0.22)" : "var(--navy)",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    flexShrink: 0,
                    fontSize: 12,
                }}
            >
                {playing ? "❚❚" : "▶"}
            </button>
            <div style={{flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 3}}>
                <div
                    role="slider"
                    aria-label="Audio progress"
                    aria-valuemin={0}
                    aria-valuemax={safeDuration || 100}
                    aria-valuenow={current}
                    onClick={e => {
                        if (!audioRef.current || !safeDuration) return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                        audioRef.current.currentTime = ratio * safeDuration;
                        setCurrent(ratio * safeDuration);
                    }}
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 2,
                        height: 22,
                        cursor: safeDuration ? "pointer" : "default"
                    }}
                >
                    {bars.map((h, idx) => {
                        const barPct = ((idx + 1) / bars.length) * 100;
                        const active = barPct <= pct;
                        return (
                            <span
                                key={idx}
                                style={{
                                    flex: 1,
                                    height: `${h}%`,
                                    borderRadius: 2,
                                    background: active
                                        ? (isMe ? "#fff" : "var(--navy)")
                                        : (isMe ? "rgba(255,255,255,0.35)" : "rgba(33,59,106,0.25)"),
                                    transition: "background 0.15s",
                                }}
                            />
                        );
                    })}
                </div>
                <div style={{display: "flex", justifyContent: "space-between", fontSize: 10, opacity: 0.8}}>
                    <span>{fmt(current)}</span>
                    <span>{safeDuration ? fmt(safeDuration) : "Voice note"}</span>
                </div>
            </div>
        </div>
    );
}

export function Messages() {
    usePageHeader("Messages", "Real-time workspace chat");
    const currentUser = appStore.currentUser;
    const {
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
        emitTyping
    } = useChat(currentUser);

    const [search, setSearch] = useState("");
    const [threadSearch, setThreadSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [draft, setDraft] = useState("");
    const [attachment, setAttachment] = useState(null);
    const [replyTo, setReplyTo] = useState(null);
    const [editingMsg, setEditingMsg] = useState(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);

    useEffect(() => {
        if (!conversations.length) return;
        try {
            const pending = sessionStorage.getItem("pendingChatConvId");
            if (pending) {
                const targetId = Number(pending);
                if (conversations.some(c => Number(c.id) === targetId)) {
                    setActiveId(targetId);
                    sessionStorage.removeItem("pendingChatConvId");
                }
            }
        } catch {
        }
    }, [conversations, setActiveId]);
    const [pinIndex, setPinIndex] = useState(0);
    const [openMenuMsgId, setOpenMenuMsgId] = useState(null);
    const [openReactMsgId, setOpenReactMsgId] = useState(null);
    const [highlightedMsgId, setHighlightedMsgId] = useState(null);
    const [showMobileSearch, setShowMobileSearch] = useState(false);

    useEffect(() => {
        if (!openMenuMsgId && !openReactMsgId) return;
        const handleOutside = e => {
            if (openMenuMsgId && !e.target.closest?.(".chat-msg-actions") && !e.target.closest?.(".chat-msg-more")) {
                setOpenMenuMsgId(null);
            }
            if (openReactMsgId && !e.target.closest?.(".chat-react-wrap")) {
                setOpenReactMsgId(null);
            }
        };
        document.addEventListener("pointerdown", handleOutside);
        return () => document.removeEventListener("pointerdown", handleOutside);
    }, [openMenuMsgId, openReactMsgId]);

    const focusMessage = msgId => {
        const el = document.getElementById(`msg-${msgId}`);
        if (el) {
            el.scrollIntoView({behavior: "smooth", block: "center"});
            setHighlightedMsgId(msgId);
            setTimeout(() => setHighlightedMsgId(null), 1500);
        }
    };
    const [showNewModal, setShowNewModal] = useState(false);
    const [newTab, setNewTab] = useState("direct");
    const [directSearch, setDirectSearch] = useState("");
    const [selectedDirectUser, setSelectedDirectUser] = useState(null);
    const [showSelectedPopover, setShowSelectedPopover] = useState(false);
    const [groupName, setGroupName] = useState("");
    const [selectedMembers, setSelectedMembers] = useState([]);
    const [groupMemberSearch, setGroupMemberSearch] = useState("");
    const [showInfo, setShowInfo] = useState(false);
    const [isClosingInfo, setIsClosingInfo] = useState(false);
    const infoCloseTimerRef = useRef(null);

    const closeInfoPane = () => {
        if (!showInfo || isClosingInfo) return;
        setIsClosingInfo(true);
        if (infoCloseTimerRef.current) clearTimeout(infoCloseTimerRef.current);
        infoCloseTimerRef.current = setTimeout(() => {
            setShowInfo(false);
            setIsClosingInfo(false);
        }, 240);
    };

    const toggleInfoPane = () => {
        if (isClosingInfo) return;
        if (showInfo) {
            closeInfoPane();
        } else {
            setShowInfo(true);
        }
    };
    const [infoTab, setInfoTab] = useState("details");
    const [chatUsers, setChatUsers] = useState(null);
    const [addMemberId, setAddMemberId] = useState("");
    const [addMemberIds, setAddMemberIds] = useState([]);
    const [addMemberSearch, setAddMemberSearch] = useState("");
    const [editingGroupName, setEditingGroupName] = useState(false);
    const [groupNameDraft, setGroupNameDraft] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const [mentionQuery, setMentionQuery] = useState(null);
    const [mentionedUsers, setMentionedUsers] = useState([]);
    const [isRecording, setIsRecording] = useState(false);
    const [recordingSec, setRecordingSec] = useState(0);
    const [recordLevels, setRecordLevels] = useState(() => Array(16).fill(18));
    const [lightboxIdx, setLightboxIdx] = useState(null);
    const bottomRef = useRef(null);
    const fileInputRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const recordChunksRef = useRef([]);
    const recordTimerRef = useRef(null);
    const recordCancelledRef = useRef(false);
    const recordStartRef = useRef(0);
    const recordRafRef = useRef(null);
    const audioCtxRef = useRef(null);

    useEffect(() => {
        chatApi.listUsers().then(setChatUsers).catch(() => {
        });
    }, []);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({behavior: "smooth"});
    }, [messages.length, activeId]);

    const activeConv = useMemo(
        () => conversations.find(c => c.id === activeId) || null,
        [conversations, activeId]
    );

    const getConvTitle = conv => {
        if (!conv) return "";
        if (conv.type === "group") return conv.name || "Group Chat";
        const other = (conv.participants || []).find(p => Number(p.id) !== Number(currentUser?.id));
        return other?.name || "Direct Chat";
    };

    const getOtherParticipant = conv => {
        if (!conv || conv.type !== "direct") return null;
        return (conv.participants || []).find(p => Number(p.id) !== Number(currentUser?.id)) || null;
    };

    const filteredConvs = useMemo(() => {
        const q = search.trim().toLowerCase();
        return conversations.filter(c => {
            if (filter === "unread" && !(c.unread_count > 0)) return false;
            if (filter === "group" && c.type !== "group") return false;
            if (filter === "direct" && c.type !== "direct") return false;
            if (q && !getConvTitle(c).toLowerCase().includes(q)) return false;
            return true;
        });
    }, [conversations, filter, search, currentUser?.id]);

    const handleSend = async e => {
        e.preventDefault();
        if (editingMsg) {
            if (!draft.trim()) return;
            const text = draft;
            const targetId = editingMsg.id;
            setDraft("");
            setEditingMsg(null);
            await editMessage(targetId, text);
            return;
        }
        if (!draft.trim() && !attachment) return;
        const text = draft;
        const file = attachment;
        const quote = replyTo;
        const mentionIds = mentionedUsers
            .filter(u => text.includes(`@${u.name}`))
            .map(u => u.id);
        setDraft("");
        setAttachment(null);
        setReplyTo(null);
        setMentionQuery(null);
        setMentionedUsers([]);
        await sendMessage(text, file, quote, mentionIds);
    };

    const apiOrigin = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/api\/?$/, "");
    const resolveMediaUrl = url => {
        if (!url) return "";
        if (/^https?:\/\//i.test(url)) return url;
        return apiOrigin ? `${apiOrigin}${url.startsWith("/") ? "" : "/"}${url}` : url;
    };

    const getAttachmentName = url => {
        if (!url) return "attachment";
        const base = url.split("/").pop().split("?")[0] || "attachment";
        return decodeURIComponent(base).replace(/^\d+_/, "");
    };

    const isAudioFile = url => /\.(webm|ogg|mp3|wav|m4a)(\?.*)?$/i.test(url || "");

    const mediaItems = useMemo(
        () =>
            messages
                .filter(m => m.attachment_url && /\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(m.attachment_url))
                .map(m => ({
                    id: m.id,
                    url: resolveMediaUrl(m.attachment_url),
                    name: getAttachmentName(m.attachment_url),
                    sender: m.sender_name,
                })),
        [messages]
    );

    useEffect(() => {
        if (lightboxIdx === null) return;
        const onKey = e => {
            if (e.key === "Escape") setLightboxIdx(null);
            else if (e.key === "ArrowLeft") setLightboxIdx(i => (i > 0 ? i - 1 : mediaItems.length - 1));
            else if (e.key === "ArrowRight") setLightboxIdx(i => (i < mediaItems.length - 1 ? i + 1 : 0));
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [lightboxIdx, mediaItems.length]);

    const openLightboxByMsgId = msgId => {
        const idx = mediaItems.findIndex(item => item.id === msgId);
        if (idx !== -1) {
            if (window.innerWidth <= 900) setShowInfo(false);
            setLightboxIdx(idx);
        }
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({audio: true});
            const recorder = new MediaRecorder(stream);
            recordChunksRef.current = [];
            recordCancelledRef.current = false;
            recorder.ondataavailable = e => {
                if (e.data?.size > 0) recordChunksRef.current.push(e.data);
            };
            recorder.onstop = async () => {
                stream.getTracks().forEach(t => t.stop());
                clearInterval(recordTimerRef.current);
                cancelAnimationFrame(recordRafRef.current);
                if (audioCtxRef.current) {
                    audioCtxRef.current.close().catch(() => {
                    });
                    audioCtxRef.current = null;
                }
                setIsRecording(false);
                setRecordingSec(0);
                setRecordLevels(Array(16).fill(18));
                if (recordCancelledRef.current || !recordChunksRef.current.length) return;
                if (Date.now() - recordStartRef.current <= 1000) {
                    showToast("Voice note must be at least 1 second", "err");
                    return;
                }
                const blob = new Blob(recordChunksRef.current, {type: recorder.mimeType || "audio/webm"});
                const file = new File([blob], `voice_note_${Date.now()}.webm`, {type: blob.type});
                await sendMessage("", file, replyTo, []);
                setReplyTo(null);
            };
            mediaRecorderRef.current = recorder;
            recordStartRef.current = Date.now();
            recorder.start();
            setIsRecording(true);
            setRecordingSec(0);
            recordTimerRef.current = setInterval(() => setRecordingSec(s => s + 1), 1000);
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    const ctx = new AudioCtx();
                    audioCtxRef.current = ctx;
                    const analyser = ctx.createAnalyser();
                    analyser.fftSize = 64;
                    ctx.createMediaStreamSource(stream).connect(analyser);
                    const data = new Uint8Array(analyser.frequencyBinCount);
                    const tick = () => {
                        analyser.getByteFrequencyData(data);
                        const next = Array.from({length: 16}, (_, i) => {
                            const v = data[i % data.length] || 0;
                            return Math.max(16, Math.min(100, Math.round((v / 255) * 100)));
                        });
                        setRecordLevels(next);
                        recordRafRef.current = requestAnimationFrame(tick);
                    };
                    tick();
                }
            } catch {
            }
        } catch {
            showToast("Microphone access denied or unavailable", "err");
        }
    };

    const stopRecording = (cancel = false) => {
        recordCancelledRef.current = cancel;
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            mediaRecorderRef.current.stop();
        }
    };

    const handleStartDirect = async userId => {
        try {
            const conv = await chatApi.startDirect(userId);
            setConversations(prev => (prev.some(c => c.id === conv.id) ? prev : [conv, ...prev]));
            setActiveId(conv.id);
            setShowNewModal(false);
        } catch (err) {
            showErrorToast(err);
        }
    };

    const handleCreateGroup = async e => {
        e.preventDefault();
        if (!groupName.trim() || !selectedMembers.length) {
            showToast("Enter a group name and select at least one member", "err");
            return;
        }
        try {
            const conv = await chatApi.createGroup({name: groupName.trim(), member_ids: selectedMembers});
            setConversations(prev => [conv, ...prev]);
            setActiveId(conv.id);
            setGroupName("");
            setSelectedMembers([]);
            setShowNewModal(false);
        } catch (err) {
            showErrorToast(err);
        }
    };

    const typingNames = Object.values(typingUsers);
    const typingText = typingNames.length === 1
        ? `${typingNames[0]} is typing...`
        : typingNames.length > 1
            ? `${typingNames.slice(0, 2).join(" and ")} are typing...`
            : "";

    const otherPeer = getOtherParticipant(activeConv);
    const teammates = chatUsers !== null
        ? chatUsers
        : getActiveUsers().filter(u => Number(u.id) !== Number(currentUser?.id));

    const isGroupAdmin =
        activeConv?.type === "group" &&
        (Number(activeConv.created_by) === Number(currentUser?.id) ||
            (activeConv.participants || []).some(
                p => Number(p.id) === Number(currentUser?.id) && p.role === "admin"
            ));

    const canEditGroupPhoto =
        activeConv?.type === "group" &&
        (Number(activeConv.created_by) === Number(currentUser?.id) ||
            Boolean(currentUser?.superAdmin));

    const groupAvatarInputRef = useRef(null);
    const [isUploadingGroupAvatar, setIsUploadingGroupAvatar] = useState(false);

    const handlePreviewAvatar = (avatarUrl, title) => {
        if (!avatarUrl) return;
        openModal(
            <ModalFrame
                title={title || "Profile Photo"}
                footer={
                    <button type="button" className="btn btn-ghost" onClick={closeModal}>
                        Close
                    </button>
                }
            >
                <div style={{display: "flex", justifyContent: "center", alignItems: "center", overflow: "hidden"}}>
                    <img
                        src={resolveMediaUrl(avatarUrl)}
                        alt={title || "Profile Photo"}
                        style={{
                            maxWidth: "100%",
                            maxHeight: "calc(100vh - 320px)",
                            width: "auto",
                            height: "auto",
                            objectFit: "contain",
                            display: "block",
                            borderRadius: 8
                        }}
                    />
                </div>
            </ModalFrame>,
            {wide: true}
        );
    };

    const handleGroupAvatarUpload = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file || !activeConv) return;
        if (file.size > CONFIG.MAX_UPLOAD_MB * 1024 * 1024) {
            return showToast(`Group photo must be ${CONFIG.MAX_UPLOAD_MB} MB or smaller.`, "err");
        }
        setIsUploadingGroupAvatar(true);
        try {
            const formData = new FormData();
            formData.append("avatar", file);
            const res = await httpClient.post(`/conversations/${activeConv.id}/avatar`, formData, {
                headers: {"Content-Type": "multipart/form-data"}
            });
            if (res?.avatar) {
                setConversations(prev =>
                    prev.map(c => (c.id === activeConv.id ? {...c, avatar: res.avatar} : c))
                );
                showToast("Group photo updated", "ok");
            }
        } catch (err) {
            showErrorToast(err);
        } finally {
            setIsUploadingGroupAvatar(false);
        }
    };

    const handleAddMultipleMembers = async () => {
        if (!activeConv || addMemberIds.length === 0) return;
        try {
            let updatedParticipants = activeConv.participants || [];
            for (const uid of addMemberIds) {
                updatedParticipants = await chatApi.updateParticipants(activeConv.id, {
                    action: "add",
                    user_id: Number(uid)
                });
            }
            setConversations(prev =>
                prev.map(c =>
                    c.id === activeConv.id ? {...c, participants: updatedParticipants} : c
                )
            );
            const count = addMemberIds.length;
            setAddMemberIds([]);
            setAddMemberSearch("");
            showToast(count === 1 ? "Member added to group" : `${count} members added to group`);
        } catch (err) {
            showErrorToast(err);
        }
    };

    const handleSaveGroupName = async (e) => {
        e?.preventDefault();
        const trimmed = groupNameDraft.trim();
        if (!activeConv || !trimmed) return;
        try {
            const updated = await chatApi.updateGroupName(activeConv.id, trimmed);
            setConversations(prev => prev.map(c => c.id === activeConv.id ? {...c, ...updated} : c));
            setEditingGroupName(false);
            showToast("Group name updated", "ok");
        } catch (err) {
            showErrorToast(err);
        }
    };

    const handleUpdateMember = async (action, userId) => {
        if (!activeConv || !userId) return;
        try {
            const updatedParticipants = await chatApi.updateParticipants(activeConv.id, {
                action,
                user_id: Number(userId)
            });
            setConversations(prev =>
                prev.map(c =>
                    c.id === activeConv.id ? {...c, participants: updatedParticipants} : c
                )
            );
            if (action === "add") setAddMemberId("");
            showToast(action === "add" ? "Member added to group" : "Member removed from group");
        } catch (err) {
            showErrorToast(err);
        }
    };

    return (
        <div className={`card chat-shell${activeConv ? " has-active" : ""}`}>
            {/* Left Pane: Conversations */}
            <div className="chat-list-pane" style={{background: "var(--surface2)"}}>
                <div style={{padding: 14, borderBottom: "1px solid var(--border)"}}>
                    <div style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 10
                    }}>
                        <div>
                            <div style={{fontWeight: 700, fontSize: 15}}>Messages</div>
                            <div className="muted" style={{fontSize: 11.5}}>Workspace communication</div>
                        </div>
                        <button className="btn btn-primary btn-sm" onClick={() => setShowNewModal(true)}
                                title="New Chat / Group" style={{fontSize: "small"}}>+
                        </button>
                    </div>
                    <input
                        className="i"
                        placeholder="Search chats, people..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={{fontSize: 12.5, padding: "7px 10px"}}
                    />
                    <div style={{display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap"}}>
                        {[["all", "All"], ["unread", "Unread"], ["group", "Groups"], ["direct", "Direct"]].map(([k, lbl]) => (
                            <button
                                key={k}
                                className="pill clickable"
                                style={{
                                    borderRadius: 9999,
                                    padding: "4px 11px",
                                    ...(filter === k ? {
                                        background: "var(--navy)",
                                        color: "#fff",
                                        borderColor: "var(--navy)"
                                    } : {})
                                }}
                                onClick={() => setFilter(k)}
                            >
                                {lbl}
                            </button>
                        ))}
                    </div>
                </div>

                <div style={{flex: 1, overflowY: "auto", padding: 8}}>
                    {loadingConvs ? (
                        <MessagesListSkeleton/>
                    ) : !filteredConvs.length ? (
                        <div style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            textAlign: "center",
                            padding: "36px 20px",
                            gap: 10
                        }}>
                            <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                                <rect x="8" y="12" width="38" height="28" rx="8" fill="var(--greySoft)"
                                      stroke="var(--border2)" strokeWidth="2"/>
                                <path d="M16 40L12 48L22 40" fill="var(--greySoft)"/>
                                <path d="M16 40L12 48L22 40" stroke="var(--border2)" strokeWidth="2"
                                      strokeLinejoin="round"/>
                                <rect x="16" y="21" width="18" height="3" rx="1.5" fill="var(--muted)" opacity="0.45"/>
                                <rect x="16" y="28" width="12" height="3" rx="1.5" fill="var(--muted)" opacity="0.35"/>
                                <rect x="24" y="26" width="32" height="22" rx="7" fill="#fff" stroke="var(--navy)"
                                      strokeWidth="2" opacity="0.9"/>
                                <path d="M48 48L52 54L42 48" fill="#fff"/>
                                <path d="M48 48L52 54L42 48" stroke="var(--navy)" strokeWidth="2"
                                      strokeLinejoin="round"/>
                                <circle cx="34" cy="37" r="2" fill="var(--navy)"/>
                                <circle cx="40" cy="37" r="2" fill="var(--navy)"/>
                                <circle cx="46" cy="37" r="2" fill="var(--navy)"/>
                            </svg>
                            <div style={{fontSize: 13.5, fontWeight: 600, color: "var(--text)"}}>No conversations yet
                            </div>
                            <div className="muted" style={{fontSize: 12}}>Click + to start a new chat</div>
                        </div>
                    ) : (
                        filteredConvs.map(c => {
                            const title = getConvTitle(c);
                            const isActive = c.id === activeId;
                            return (
                                <div
                                    key={c.id}
                                    onClick={() => setActiveId(c.id)}
                                    className="clickable"
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 10,
                                        padding: "10px 10px",
                                        borderRadius: 10,
                                        background: isActive ? "var(--navySoft)" : "transparent",
                                        marginBottom: 4
                                    }}
                                >
                                    {(() => {
                                        const peer = c.type !== "group" ? (c.participants || []).find(p => Number(p.id) !== Number(currentUser?.id)) : null;
                                        const avatarUrl = c.type === "group" ? c.avatar : peer?.avatar;
                                        return (
                                            <div
                                                onClick={avatarUrl ? (e) => {
                                                    e.stopPropagation();
                                                    handlePreviewAvatar(avatarUrl, title);
                                                } : undefined}
                                                title={avatarUrl ? "Preview photo" : undefined}
                                                style={{
                                                    width: 36,
                                                    height: 36,
                                                    borderRadius: "50%",
                                                    background: c.type === "group" ? (c.avatar ? "#ffffff" : "var(--green)") : "var(--navy)",
                                                    color: "#fff",
                                                    display: "grid",
                                                    placeItems: "center",
                                                    fontWeight: 700,
                                                    fontSize: 12,
                                                    flexShrink: 0,
                                                    overflow: "hidden",
                                                    border: c.avatar ? "1.5px solid #cbd5e1" : "none",
                                                    cursor: avatarUrl ? "pointer" : "default"
                                                }}
                                            >
                                                {avatarUrl ? (
                                                    <img src={resolveMediaUrl(avatarUrl)} alt={title} style={{
                                                        width: "100%",
                                                        height: "100%",
                                                        objectFit: "cover",
                                                        display: "block"
                                                    }}/>
                                                ) : title.slice(0, 2).toUpperCase()}
                                            </div>
                                        );
                                    })()}
                                    <div style={{minWidth: 0, flex: 1}}>
                                        <div style={{fontWeight: 650, fontSize: 13}} className="ellipsis">{title}</div>
                                        <div className="muted ellipsis" style={{fontSize: 11.5}}>
                                            {c.latest_message?.body || (() => {
                                                const att = c.latest_message?.attachment_url || c.latest_message?.attachment_path;
                                                if (!att) return "No messages yet";
                                                return isAudioFile(att) ? "🎙️ Voice note" : "📎 Attachment";
                                            })()}
                                        </div>
                                    </div>
                                    {c.unread_count > 0 ? (
                                        <span className="badge b-navy" style={{fontSize: 10.5}}>{c.unread_count}</span>
                                    ) : null}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Center Pane: Active Thread */}
            <div className="chat-thread-pane" style={{position: "relative"}}>
                {activeConv ? (
                    <>
                        <div style={{
                            padding: "12px 16px",
                            borderBottom: "1px solid var(--border)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 8
                        }}>
                            <div style={{display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1}}>
                                <button className="btn btn-ghost btn-sm chat-back-btn" style={{flexShrink: 0}}
                                        onClick={() => {
                                            if (activeId && messages.length === 0 && !activeConv?.last_message) {
                                                setConversations(prev => prev.filter(c => c.id !== activeId));
                                            }
                                            setActiveId(null);
                                            setShowInfo(false);
                                        }}>←
                                </button>
                                <div style={{minWidth: 0, flex: 1}}>
                                    <div style={{minWidth: 0}}>
                                        <div style={{display: "flex", alignItems: "center", gap: 10, minWidth: 0}}>
                                            {(() => {
                                                const hdrAvatar = activeConv.type === "group" ? activeConv.avatar : otherPeer?.avatar;
                                                const hdrTitle = getConvTitle(activeConv);
                                                return (
                                                    <div
                                                        onClick={hdrAvatar ? () => handlePreviewAvatar(hdrAvatar, hdrTitle) : undefined}
                                                        title={hdrAvatar ? "Preview photo" : undefined}
                                                        style={{
                                                            width: 34,
                                                            height: 34,
                                                            borderRadius: "50%",
                                                            background: activeConv.type === "group" ? (hdrAvatar ? "#ffffff" : "var(--green)") : "var(--navy)",
                                                            color: "#fff",
                                                            display: "grid",
                                                            placeItems: "center",
                                                            fontWeight: 700,
                                                            fontSize: 12,
                                                            flexShrink: 0,
                                                            overflow: "hidden",
                                                            border: hdrAvatar ? "1.5px solid #cbd5e1" : "none",
                                                            cursor: hdrAvatar ? "pointer" : "default"
                                                        }}
                                                    >
                                                        {hdrAvatar ? (
                                                            <img src={resolveMediaUrl(hdrAvatar)} alt={hdrTitle}
                                                                 style={{
                                                                     width: "100%",
                                                                     height: "100%",
                                                                     objectFit: "cover",
                                                                     display: "block"
                                                                 }}/>
                                                        ) : hdrTitle.slice(0, 2).toUpperCase()}
                                                    </div>
                                                );
                                            })()}
                                            <div style={{minWidth: 0}}>
                                                <div className="ellipsis" style={{
                                                    fontWeight: 700,
                                                    fontSize: 14.5
                                                }}>{getConvTitle(activeConv)}</div>
                                                <div className="muted ellipsis" style={{fontSize: 11.5}}>
                                                    {activeConv.type === "group"
                                                        ? `${activeConv.participants?.length || 0} members`
                                                        : otherPeer?.online ? "Online" : "Offline"}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div style={{display: "flex", gap: 8, alignItems: "center", flexShrink: 0}}>
                                <input
                                    className="i chat-thread-search-inline"
                                    placeholder="Search in chat..."
                                    value={threadSearch}
                                    onChange={e => setThreadSearch(e.target.value)}
                                    style={{width: 150, fontSize: 12, padding: "5px 9px"}}
                                />
                                <button
                                    type="button"
                                    className="icon-sq chat-thread-search-btn"
                                    title="Search in chat"
                                    aria-label="Search in chat"
                                    onClick={() => setShowMobileSearch(true)}
                                >
                                    <Icon name="search"/>
                                </button>
                                <button
                                    className="icon-sq"
                                    title="Conversation Info"
                                    aria-label="Conversation Info"
                                    style={showInfo ? {
                                        background: "var(--navySoft)",
                                        color: "var(--navy)",
                                        borderColor: "#c2d2f2"
                                    } : undefined}
                                    onClick={toggleInfoPane}
                                >
                                    <Icon name="info"/>
                                </button>
                                <button
                                    className="icon-sq"
                                    title="Close chat"
                                    aria-label="Close chat"
                                    onClick={() => {
                                        if (activeId && messages.length === 0 && !activeConv?.last_message) {
                                            setConversations(prev => prev.filter(c => c.id !== activeId));
                                        }
                                        setActiveId(null);
                                        setShowInfo(false);
                                    }}
                                >
                                    ✕
                                </button>
                            </div>
                        </div>

                        {(() => {
                            const pinned = messages.filter(m => m.is_pinned && m.body !== "This message was deleted");
                            if (!pinned.length) return null;
                            const safeIdx = Math.min(pinIndex, pinned.length - 1);
                            const activePin = pinned[safeIdx];
                            return (
                                <div style={{
                                    padding: "7px 14px",
                                    background: "var(--navySoft)",
                                    borderBottom: "1px solid #c2d2f2",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    gap: 8,
                                    fontSize: 12
                                }}>
                                    <div
                                        className="ellipsis clickable"
                                        onClick={() => focusMessage(activePin.id)}
                                        title="Jump to pinned message"
                                        style={{display: "flex", alignItems: "center", gap: 6, minWidth: 0, flex: 1}}
                                    >
                                        <span className="chat-pin-ico" style={{
                                            color: "var(--navy)",
                                            display: "inline-flex",
                                            alignItems: "center",
                                            flexShrink: 0
                                        }}><Icon name="pin"/></span>
                                        <b style={{color: "var(--navy)", flexShrink: 0}}>Pinned
                                            ({safeIdx + 1}/{pinned.length}):</b>
                                        <span className="ellipsis">{activePin.body || "Attachment"}</span>
                                    </div>
                                    <div style={{display: "flex", alignItems: "center", gap: 4, flexShrink: 0}}>
                                        {pinned.length > 1 ? (
                                            <>
                                                <button type="button" className="icon-sq"
                                                        style={{width: 24, height: 24, borderRadius: 6, fontSize: 13}}
                                                        title="Previous pinned"
                                                        onClick={() => setPinIndex(i => (i - 1 + pinned.length) % pinned.length)}>‹
                                                </button>
                                                <button type="button" className="icon-sq"
                                                        style={{width: 24, height: 24, borderRadius: 6, fontSize: 13}}
                                                        title="Next pinned"
                                                        onClick={() => setPinIndex(i => (i + 1) % pinned.length)}>›
                                                </button>
                                            </>
                                        ) : null}
                                        <button type="button" className="icon-sq chat-pin-ico"
                                                style={{width: 24, height: 24, borderRadius: 6}} title="Unpin"
                                                aria-label="Unpin" onClick={() => togglePin(activePin.id)}><Icon
                                            name="unpin"/></button>
                                    </div>
                                </div>
                            );
                        })()}

                        <div style={{
                            flex: 1,
                            overflowY: "auto",
                            padding: 16,
                            background: "var(--surface2)",
                            display: "flex",
                            flexDirection: "column",
                            gap: 12
                        }}>
                            {loadingMsgs ? (
                                <MessagesThreadSkeleton/>
                            ) : messages.length === 0 && !threadSearch.trim() ? (
                                <div className="chat-wave-wrap">
                                    <button
                                        type="button"
                                        className="chat-wave-card"
                                        onClick={() => {
                                            const myName = currentUser?.name || "there";
                                            if (activeConv.type === "group") {
                                                const memberNames = (activeConv.participants || []).map(p => p.name).filter(Boolean).join(", ");
                                                const groupName = activeConv.name || "Group Chat";
                                                sendMessage(`👋 Hii everyone! I'm ${myName}\nWelcome to ${groupName}${memberNames ? `\nMembers: ${memberNames}` : ""}`);
                                            } else {
                                                sendMessage(`👋 Hii, I'm ${myName}!`);
                                            }
                                        }}
                                    >
                                        <span className="chat-wave-emoji">&#128075;</span>
                                        <div className="chat-wave-title">
                                            {activeConv.type === "group"
                                                ? `Welcome to ${activeConv.name || "Group Chat"}`
                                                : `Say Hi to ${otherPeer?.name || "them"}`}
                                        </div>
                                        {activeConv.type === "group" && (activeConv.participants || []).length > 0 && (() => {
                                            const participants = activeConv.participants || [];
                                            const maxVisible = 6;
                                            const visible = participants.slice(0, maxVisible);
                                            const remaining = participants.length - visible.length;
                                            return (
                                                <div className="chat-wave-chips">
                                                    {visible.map(p => (
                                                        <span key={p.id} className="chat-wave-chip">{p.name}</span>
                                                    ))}
                                                    {remaining > 0 ? (
                                                        <span className="chat-wave-chip"
                                                              style={{fontWeight: 700}}>+{remaining} more</span>
                                                    ) : null}
                                                </div>
                                            );
                                        })()}
                                        <div className="chat-wave-sub">
                                            {activeConv.type === "group"
                                                ? "No messages yet. Click to greet the group!"
                                                : "No messages yet. Click to start chatting!"}
                                        </div>
                                        <div className="chat-wave-pill">
                                            {activeConv.type === "group"
                                                ? `Send: "Hii everyone! I'm ${currentUser?.name || "there"} — welcome to ${activeConv.name || "Group Chat"} 👋"`
                                                : `Send: "Hii, I'm ${currentUser?.name || "there"}! 👋"`}
                                        </div>
                                    </button>
                                </div>
                            ) : (
                                (threadSearch.trim()
                                        ? messages.filter(m => (m.body || "").toLowerCase().includes(threadSearch.trim().toLowerCase()))
                                        : messages
                                ).map((m, idx, arr) => {
                                    const isMe = Number(m.sender_id) === Number(currentUser?.id);
                                    const dayKey = m.created_at ? new Date(m.created_at).toDateString() : "";
                                    const prevDayKey = idx > 0 && arr[idx - 1]?.created_at
                                        ? new Date(arr[idx - 1].created_at).toDateString()
                                        : "";
                                    const showDaySep = dayKey && dayKey !== prevDayKey;
                                    const timeLabel = m.created_at
                                        ? new Date(m.created_at).toLocaleTimeString([], {
                                            hour: "2-digit",
                                            minute: "2-digit"
                                        })
                                        : "";
                                    const msgTime = m.created_at ? Date.parse(m.created_at) : 0;
                                    const isSeen = isMe && msgTime > 0 && (activeConv.participants || []).some(
                                        p => Number(p.id) !== Number(currentUser?.id) && p.last_read_at && Date.parse(p.last_read_at) >= msgTime
                                    );
                                    const isImage = m.attachment_url && /\.(png|jpe?g|gif|webp)$/i.test(m.attachment_url);
                                    return (
                                        <React.Fragment key={m.id}>
                                            {showDaySep ? (
                                                <div style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: 10,
                                                    margin: "8px 0"
                                                }}>
                                                    <div style={{flex: 1, height: 1, background: "var(--border)"}}/>
                                                    <span className="pill" style={{
                                                        borderRadius: 9999,
                                                        fontSize: 10.5,
                                                        fontWeight: 600,
                                                        color: "var(--muted)"
                                                    }}>
                            {formatDayLabel(m.created_at)}
                          </span>
                                                    <div style={{flex: 1, height: 1, background: "var(--border)"}}/>
                                                </div>
                                            ) : null}
                                            <div
                                                id={`msg-${m.id}`}
                                                className={`chat-msg-row${highlightedMsgId === m.id ? " chat-msg-highlight" : ""}`}
                                                style={{
                                                    display: "flex",
                                                    alignItems: "flex-start",
                                                    gap: 8,
                                                    flexDirection: isMe ? "row-reverse" : "row",
                                                    padding: "2px 4px"
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        width: 26,
                                                        height: 26,
                                                        borderRadius: "50%",
                                                        background: isMe ? "var(--navy)" : "var(--green)",
                                                        color: "#fff",
                                                        display: "grid",
                                                        placeItems: "center",
                                                        fontSize: 10,
                                                        fontWeight: 700,
                                                        flexShrink: 0,
                                                        overflow: "hidden"
                                                    }}
                                                    title={m.sender_name || (isMe ? "You" : "")}
                                                >
                                                    {m.sender_avatar ? (
                                                        <img src={m.sender_avatar} alt="" style={{
                                                            width: "100%",
                                                            height: "100%",
                                                            objectFit: "cover"
                                                        }}/>
                                                    ) : (
                                                        (m.sender_name || "U").slice(0, 2).toUpperCase()
                                                    )}
                                                </div>
                                                <div style={{
                                                    display: "flex",
                                                    flexDirection: "column",
                                                    alignItems: isMe ? "flex-end" : "flex-start",
                                                    maxWidth: "78%"
                                                }}>
                                                    {activeConv.type === "group" && !isMe ? (
                                                        <div className="muted" style={{
                                                            fontSize: 10.5,
                                                            fontWeight: 600,
                                                            marginBottom: 2
                                                        }}>{m.sender_name}</div>
                                                    ) : null}
                                                    <div style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: 8,
                                                        flexDirection: isMe ? "row-reverse" : "row",
                                                        maxWidth: "100%",
                                                        position: "relative"
                                                    }}>
                                                        <div
                                                            style={{
                                                                maxWidth: "100%",
                                                                padding: "9px 14px",
                                                                borderRadius: 18,
                                                                fontSize: 13,
                                                                overflowWrap: "anywhere",
                                                                background: isMe ? "var(--navy)" : "var(--greySoft)",
                                                                color: isMe ? "#fff" : "var(--text)"
                                                            }}
                                                        >
                                                            {m.reply_to ? (
                                                                <div
                                                                    role="button"
                                                                    tabIndex={0}
                                                                    title="Jump to replied message"
                                                                    onClick={() => jumpToMessage(m.reply_to.id)}
                                                                    onKeyDown={e => {
                                                                        if (e.key === "Enter" || e.key === " ") jumpToMessage(m.reply_to.id);
                                                                    }}
                                                                    style={{
                                                                        fontSize: 11,
                                                                        padding: "4px 8px",
                                                                        marginBottom: 6,
                                                                        borderRadius: 8,
                                                                        background: isMe ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.06)",
                                                                        borderLeft: "3px solid var(--green)",
                                                                        cursor: "pointer"
                                                                    }}
                                                                >
                                                                    <div
                                                                        style={{fontWeight: 700}}>{m.reply_to.sender_name}</div>
                                                                    <div
                                                                        className="ellipsis">{m.reply_to.body || "Attachment"}</div>
                                                                </div>
                                                            ) : null}
                                                            {m.attachment_url ? (
                                                                (() => {
                                                                    const mediaUrl = resolveMediaUrl(m.attachment_url);
                                                                    return isImage ? (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => openLightboxByMsgId(m.id)}
                                                                            style={{
                                                                                background: "none",
                                                                                border: "none",
                                                                                padding: 0,
                                                                                cursor: "pointer",
                                                                                display: "block",
                                                                                maxWidth: "100%"
                                                                            }}
                                                                        >
                                                                            <img src={mediaUrl}
                                                                                 alt={getAttachmentName(m.attachment_url)}
                                                                                 style={{
                                                                                     maxWidth: "100%",
                                                                                     width: 220,
                                                                                     height: "auto",
                                                                                     borderRadius: 10,
                                                                                     display: "block",
                                                                                     marginBottom: m.body ? 6 : 0
                                                                                 }}/>
                                                                        </button>
                                                                    ) : isAudioFile(m.attachment_url) ? (
                                                                        <div style={{marginBottom: m.body ? 6 : 0}}>
                                                                            <AudioNotePlayer key={mediaUrl}
                                                                                             src={mediaUrl}
                                                                                             isMe={isMe}/>
                                                                            <div style={{
                                                                                fontSize: 11,
                                                                                opacity: 0.85,
                                                                                marginTop: 2
                                                                            }}>{getAttachmentName(m.attachment_url)}</div>
                                                                        </div>
                                                                    ) : (
                                                                        <a href={mediaUrl} target="_blank"
                                                                           rel="noreferrer" style={{
                                                                            color: isMe ? "#fff" : "var(--navy)",
                                                                            textDecoration: "underline",
                                                                            display: "block",
                                                                            marginBottom: m.body ? 4 : 0,
                                                                            wordBreak: "break-word"
                                                                        }}>
                                                                            📎 {getAttachmentName(m.attachment_url)}
                                                                        </a>
                                                                    );
                                                                })()
                                                            ) : null}
                                                            {m.body === "This message was deleted" ? (
                                                                <span style={{fontStyle: "italic", opacity: 0.75}}>This message was deleted</span>
                                                            ) : renderMessageBody(m.body, isMe)}
                                                        </div>
                                                        {!m.optimistic && m.body !== "This message was deleted" ? (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    className="chat-msg-more"
                                                                    title="Message actions"
                                                                    onClick={() => setOpenMenuMsgId(prev => (prev === m.id ? null : m.id))}
                                                                >
                                                                    ⋮
                                                                </button>
                                                                <span
                                                                    className={`chat-msg-actions${openMenuMsgId === m.id ? " open" : ""}`}
                                                                    style={{
                                                                        background: "#fff",
                                                                        border: "1px solid var(--border)",
                                                                        borderRadius: 9999,
                                                                        padding: "2px 8px",
                                                                        boxShadow: "0 2px 8px rgba(13,27,52,0.08)",
                                                                        flexShrink: 0
                                                                    }}
                                                                >
                                <span className="chat-react-wrap"
                                      style={{position: "relative", display: "inline-flex", alignItems: "center"}}>
                                  <button type="button" title="React" style={{
                                      background: "none",
                                      border: "none",
                                      color: "var(--text2)",
                                      cursor: "pointer",
                                      fontSize: 12,
                                      padding: "1px 2px",
                                      display: "inline-flex",
                                      alignItems: "center"
                                  }} onClick={() => setOpenReactMsgId(prev => (prev === m.id ? null : m.id))}>😊</button>
                                    {openReactMsgId === m.id ? (
                                        <span style={{
                                            position: "absolute",
                                            bottom: "calc(100% + 6px)",
                                            left: 0,
                                            background: "#fff",
                                            border: "1px solid var(--border)",
                                            borderRadius: 12,
                                            padding: 6,
                                            display: "grid",
                                            gridTemplateColumns: "repeat(5, 24px)",
                                            gap: 4,
                                            maxHeight: 148,
                                            overflowY: "auto",
                                            boxShadow: "var(--shadow2)",
                                            zIndex: 30
                                        }}>
                                      {[
                                          "👍", "👎", "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍",
                                          "😂", "🤣", "😊", "😍", "🥰", "😎", "🤩", "🥳", "😮", "😢",
                                          "😭", "😡", "🤯", "🤔", "🙄", "👏", "🙌", "🙏", "🤝", "💪",
                                          "🔥", "✨", "🎉", "🎊", "💯", "✅", "❌", "⭐", "🚀", "💡",
                                          "👀", "💬", "📌", "📎", "📅", "⏰", "🏆", "🎯", "💼", "☕"
                                      ].map(em => (
                                          <button
                                              key={em}
                                              type="button"
                                              style={{
                                                  background: "none",
                                                  border: "none",
                                                  cursor: "pointer",
                                                  fontSize: 14,
                                                  width: 24,
                                                  height: 24
                                              }}
                                              onClick={() => {
                                                  reactToMessage(m.id, em);
                                                  setOpenReactMsgId(null);
                                              }}
                                          >
                                              {em}
                                          </button>
                                      ))}
                                    </span>
                                    ) : null}
                                </span>
                                <button type="button" title="Reply" style={{
                                    background: "none",
                                    border: "none",
                                    color: "var(--text2)",
                                    cursor: "pointer",
                                    padding: "1px 2px",
                                    display: "inline-flex",
                                    alignItems: "center"
                                }} onClick={() => setReplyTo(m)}><Icon name="reply"/></button>
                                <button type="button" title={m.is_pinned ? "Unpin" : "Pin"} style={{
                                    background: "none",
                                    border: "none",
                                    color: m.is_pinned ? "var(--navy)" : "var(--text2)",
                                    cursor: "pointer",
                                    padding: "1px 2px",
                                    display: "inline-flex",
                                    alignItems: "center"
                                }} onClick={() => togglePin(m.id)}><Icon name="pin"/></button>
                                                                    {isMe ? (
                                                                        <>
                                                                            <button type="button" title="Edit" style={{
                                                                                background: "none",
                                                                                border: "none",
                                                                                color: "var(--text2)",
                                                                                cursor: "pointer",
                                                                                padding: "1px 2px",
                                                                                display: "inline-flex",
                                                                                alignItems: "center"
                                                                            }} onClick={() => {
                                                                                setEditingMsg(m);
                                                                                setDraft(m.body || "");
                                                                            }}><Icon name="edit"/></button>
                                                                            <button
                                                                                type="button"
                                                                                title="Delete"
                                                                                style={{
                                                                                    background: "none",
                                                                                    border: "none",
                                                                                    color: "var(--red)",
                                                                                    cursor: "pointer",
                                                                                    padding: "1px 2px",
                                                                                    display: "inline-flex",
                                                                                    alignItems: "center"
                                                                                }}
                                                                                onClick={() => setConfirmDeleteId(m.id)}
                                                                            >
                                                                                <Icon name="del"/>
                                                                            </button>
                                                                        </>
                                                                    ) : null}
                              </span>
                                                            </>
                                                        ) : null}
                                                    </div>
                                                    <div className="muted" style={{
                                                        fontSize: 10,
                                                        marginTop: 3,
                                                        display: "flex",
                                                        gap: 8,
                                                        alignItems: "center",
                                                        flexWrap: "wrap"
                                                    }}>
                                                        {Object.entries(m.reactions || {}).map(([emoji, uids]) => (
                                                            <button
                                                                key={emoji}
                                                                type="button"
                                                                onClick={() => reactToMessage(m.id, emoji)}
                                                                style={{
                                                                    padding: "1px 6px",
                                                                    borderRadius: 9999,
                                                                    border: "1px solid var(--border)",
                                                                    background: "#fff",
                                                                    fontSize: 10.5,
                                                                    cursor: "pointer"
                                                                }}
                                                            >
                                                                {emoji} {Array.isArray(uids) ? uids.length : uids}
                                                            </button>
                                                        ))}
                                                        <span>{timeLabel}{m.edited_at ? " (edited)" : ""}{isMe ? (isSeen ? " ✓✓" : " ✓") : ""}</span>
                                                        {m.is_pinned && m.body !== "This message was deleted" ? (
                                                            <button
                                                                type="button"
                                                                className="chat-pin-ico"
                                                                title="Pinned — click to unpin"
                                                                onClick={() => togglePin(m.id)}
                                                                style={{
                                                                    background: "none",
                                                                    border: "none",
                                                                    color: "var(--navy)",
                                                                    cursor: "pointer",
                                                                    padding: 0,
                                                                    display: "inline-flex",
                                                                    alignItems: "center"
                                                                }}
                                                            >
                                                                <Icon name="pin"/>
                                                            </button>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            </div>
                                        </React.Fragment>
                                    );
                                })
                            )}
                            {typingText ? <div className="muted"
                                               style={{fontSize: 11.5, fontStyle: "italic"}}>{typingText}</div> : null}
                            <div ref={bottomRef}/>
                        </div>

                        <div style={{borderTop: "1px solid var(--border)", background: "#fff"}}>
                            {editingMsg ? (
                                <div style={{
                                    padding: "6px 12px",
                                    background: "var(--amberSoft)",
                                    borderBottom: "1px solid var(--border2)",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    fontSize: 11.5
                                }}>
                                    <span className="ellipsis">Editing message</span>
                                    <button type="button" className="btn btn-ghost btn-sm" style={{padding: "1px 6px"}}
                                            onClick={() => {
                                                setEditingMsg(null);
                                                setDraft("");
                                            }}>✕
                                    </button>
                                </div>
                            ) : null}
                            {replyTo ? (
                                <div style={{
                                    padding: "6px 12px",
                                    background: "var(--surface2)",
                                    borderBottom: "1px solid var(--border2)",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    fontSize: 11.5
                                }}>
                                    <span
                                        className="ellipsis">Replying to <b>{replyTo.sender_name}</b>: {replyTo.body || "Attachment"}</span>
                                    <button type="button" className="btn btn-ghost btn-sm" style={{padding: "1px 6px"}}
                                            onClick={() => setReplyTo(null)}>✕
                                    </button>
                                </div>
                            ) : null}
                            {attachment ? (
                                <div style={{
                                    padding: "6px 12px",
                                    background: "var(--surface2)",
                                    borderBottom: "1px solid var(--border2)",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    fontSize: 11.5
                                }}>
                                    {attachment.type?.startsWith("image/") ? (
                                        <img
                                            src={URL.createObjectURL(attachment)}
                                            alt={attachment.name}
                                            style={{
                                                width: 36,
                                                height: 36,
                                                objectFit: "cover",
                                                borderRadius: 6,
                                                flexShrink: 0,
                                                border: "1px solid var(--border2)"
                                            }}
                                        />
                                    ) : null}
                                    <span className="ellipsis">📎 {attachment.name}</span>
                                    <button type="button" className="btn btn-ghost btn-sm" style={{padding: "1px 6px"}}
                                            onClick={() => setAttachment(null)}>✕
                                    </button>
                                </div>
                            ) : null}
                            <div
                                style={{position: "relative"}}
                                onDragOver={e => {
                                    e.preventDefault();
                                    setIsDragging(true);
                                }}
                                onDragLeave={() => setIsDragging(false)}
                                onDrop={e => {
                                    e.preventDefault();
                                    setIsDragging(false);
                                    const f = e.dataTransfer?.files?.[0];
                                    if (f) setAttachment(f);
                                }}
                            >
                                {isDragging ? (
                                    <div style={{
                                        position: "absolute",
                                        inset: 0,
                                        background: "rgba(33,59,106,0.12)",
                                        border: "2px dashed var(--navy)",
                                        borderRadius: 10,
                                        display: "grid",
                                        placeItems: "center",
                                        fontWeight: 700,
                                        color: "var(--navy)",
                                        zIndex: 25,
                                        pointerEvents: "none"
                                    }}>
                                        Drop file to attach
                                    </div>
                                ) : null}
                                {mentionQuery !== null ? (() => {
                                    const candidates = (activeConv?.participants || []).filter(
                                        p => Number(p.id) !== Number(currentUser?.id) && p.name.toLowerCase().includes(mentionQuery.toLowerCase())
                                    );
                                    if (!candidates.length) return null;
                                    return (
                                        <div className="card" style={{
                                            position: "absolute",
                                            bottom: "calc(100% + 4px)",
                                            left: 12,
                                            right: 12,
                                            maxWidth: 280,
                                            maxHeight: 180,
                                            overflowY: "auto",
                                            padding: 6,
                                            zIndex: 30,
                                            boxShadow: "var(--shadow2)"
                                        }}>
                                            {candidates.map(p => (
                                                <button
                                                    key={p.id}
                                                    type="button"
                                                    className="btn btn-ghost btn-sm"
                                                    style={{
                                                        width: "100%",
                                                        justifyContent: "flex-start",
                                                        gap: 8,
                                                        padding: "6px 8px"
                                                    }}
                                                    onClick={() => {
                                                        setDraft(prev => prev.replace(/@([^\s@]*)$/, `@${p.name} `));
                                                        setMentionedUsers(prev => (prev.some(u => u.id === p.id) ? prev : [...prev, {
                                                            id: p.id,
                                                            name: p.name
                                                        }]));
                                                        setMentionQuery(null);
                                                    }}
                                                >
                                                    <span style={{fontWeight: 650}}>{p.name}</span>
                                                    {p.role ? <span className="muted"
                                                                    style={{fontSize: 11}}>{p.role}</span> : null}
                                                </button>
                                            ))}
                                        </div>
                                    );
                                })() : null}
                                <form onSubmit={handleSend}
                                      style={{padding: 12, display: "flex", gap: 8, alignItems: "center"}}>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip"
                                        style={{display: "none"}}
                                        onChange={e => setAttachment(e.target.files?.[0] || null)}
                                    />
                                    <button type="button" className="icon-sq" title="Attach file" data-tip="Attach file"
                                            aria-label="Attach file" onClick={() => fileInputRef.current?.click()}>
                                        <Icon name="attach"/>
                                    </button>
                                    {isRecording ? (
                                        <div style={{
                                            flex: 1,
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 8,
                                            padding: "6px 10px",
                                            borderRadius: 10,
                                            background: "var(--redSoft, #fde8e8)",
                                            color: "var(--red)"
                                        }}>
                                            <span style={{
                                                fontWeight: 700,
                                                fontSize: 12.5,
                                                flexShrink: 0
                                            }}>● {Math.floor(recordingSec / 60)}:{String(recordingSec % 60).padStart(2, "0")}</span>
                                            <div style={{
                                                flex: 1,
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 2,
                                                height: 22,
                                                minWidth: 60
                                            }}>
                                                {recordLevels.map((lvl, idx) => (
                                                    <span key={idx} style={{
                                                        flex: 1,
                                                        height: `${lvl}%`,
                                                        background: "var(--red)",
                                                        borderRadius: 2,
                                                        transition: "height 0.08s ease"
                                                    }}/>
                                                ))}
                                            </div>
                                            <button type="button" className="btn btn-ghost btn-sm"
                                                    style={{padding: "2px 8px"}}
                                                    onClick={() => stopRecording(true)}>Cancel
                                            </button>
                                            <button type="button" className="btn btn-primary btn-sm"
                                                    style={{padding: "2px 10px"}}
                                                    onClick={() => stopRecording(false)}>Send Voice
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <button type="button" className="icon-sq" title="Record voice note"
                                                    data-tip="Record voice note" aria-label="Record voice note"
                                                    onClick={startRecording}>
                                                <Icon name="mic"/>
                                            </button>
                                            <input
                                                className="i"
                                                placeholder="Write a message... (Type @ to mention, or paste/drop a file)"
                                                value={draft}
                                                onPaste={e => {
                                                    const item = Array.from(e.clipboardData?.items || []).find(i => i.kind === "file");
                                                    if (item) {
                                                        const f = item.getAsFile();
                                                        if (f) {
                                                            e.preventDefault();
                                                            setAttachment(f);
                                                        }
                                                    }
                                                }}
                                                onKeyDown={e => {
                                                    if (e.key === "Backspace" && e.target.selectionStart === e.target.selectionEnd && mentionedUsers.length > 0) {
                                                        const cursor = e.target.selectionStart ?? draft.length;
                                                        const before = draft.slice(0, cursor);
                                                        const matched = [...mentionedUsers]
                                                            .sort((a, b) => (b.name?.length || 0) - (a.name?.length || 0))
                                                            .find(u => before.endsWith(`@${u.name} `) || before.endsWith(`@${u.name}`));
                                                        if (matched) {
                                                            e.preventDefault();
                                                            const token = before.endsWith(`@${matched.name} `) ? `@${matched.name} ` : `@${matched.name}`;
                                                            const nextBefore = before.slice(0, before.length - token.length);
                                                            const nextDraft = nextBefore + draft.slice(cursor);
                                                            setDraft(nextDraft);
                                                            setMentionedUsers(prev => prev.filter(u => u.id !== matched.id || nextDraft.includes(`@${u.name}`)));
                                                            setMentionQuery(null);
                                                            const nextPos = nextBefore.length;
                                                            requestAnimationFrame(() => {
                                                                try {
                                                                    e.target.setSelectionRange(nextPos, nextPos);
                                                                } catch (_) {
                                                                }
                                                            });
                                                        }
                                                    }
                                                }}
                                                onChange={e => {
                                                    const val = e.target.value;
                                                    setDraft(val);
                                                    const m = val.match(/@([^\s@]*)$/);
                                                    setMentionQuery(m ? m[1] : null);
                                                    emitTyping();
                                                }}
                                            />
                                            <button className="btn btn-primary" type="submit">Send</button>
                                        </>
                                    )}
                                </form>
                            </div>
                        </div>
                    </>
                ) : (<div className="chat-empty-container">
                        <ChatEmptyState/>
                    </div>
                    /*<div style={{flex: 1, display: "grid", placeItems: "center"}} className="muted">
                        Select a conversation or click + to start chatting
                    </div>*/
                )}
                {lightboxIdx !== null && mediaItems[lightboxIdx] ? (
                    <div
                        onClick={() => setLightboxIdx(null)}
                        style={{
                            position: "fixed",
                            inset: 0,
                            background: "rgba(10, 18, 34, 0.86)",
                            backdropFilter: "blur(4px)",
                            zIndex: 9999,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 16,
                        }}
                    >
                        <div
                            onClick={e => e.stopPropagation()}
                            style={{
                                width: "100%",
                                maxWidth: 780,
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                color: "#fff",
                                marginBottom: 10,
                                gap: 8,
                            }}
                        >
                            <div style={{minWidth: 0}}>
                                <div className="ellipsis"
                                     style={{fontWeight: 700, fontSize: 13.5}}>{mediaItems[lightboxIdx].name}</div>
                                <div style={{
                                    fontSize: 11.5,
                                    opacity: 0.75
                                }}>{lightboxIdx + 1} / {mediaItems.length}</div>
                            </div>
                            <div style={{display: "flex", gap: 8, flexShrink: 0}}>
                                <a
                                    href={mediaItems[lightboxIdx].url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="btn btn-sm"
                                    style={{
                                        background: "rgba(255,255,255,0.16)",
                                        color: "#fff",
                                        border: "1px solid rgba(255,255,255,0.25)",
                                        textDecoration: "none"
                                    }}
                                >
                                    Open
                                </a>
                                <button
                                    type="button"
                                    aria-label="Close media viewer"
                                    className="btn btn-sm"
                                    style={{
                                        background: "rgba(255,255,255,0.16)",
                                        color: "#fff",
                                        border: "1px solid rgba(255,255,255,0.25)",
                                        padding: "4px 10px"
                                    }}
                                    onClick={() => setLightboxIdx(null)}
                                >
                                    ✕
                                </button>
                            </div>
                        </div>
                        <div
                            onClick={e => e.stopPropagation()}
                            style={{
                                position: "relative",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                width: "100%",
                                maxWidth: 780,
                                minHeight: "min(60vh, 420px)",
                                padding: "0 48px"
                            }}
                        >
                            {mediaItems.length > 1 ? (
                                <button
                                    type="button"
                                    aria-label="Previous media"
                                    onClick={() => setLightboxIdx(i => (i > 0 ? i - 1 : mediaItems.length - 1))}
                                    style={{
                                        position: "absolute",
                                        left: 0,
                                        top: "50%",
                                        transform: "translateY(-50%)",
                                        zIndex: 2,
                                        width: 40,
                                        height: 40,
                                        borderRadius: "50%",
                                        border: "1px solid rgba(255,255,255,0.3)",
                                        background: "rgba(13,27,52,0.75)",
                                        color: "#fff",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        padding: 0,
                                    }}
                                >
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                         strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="15 18 9 12 15 6"/>
                                    </svg>
                                </button>
                            ) : null}
                            <img
                                src={mediaItems[lightboxIdx].url}
                                alt={mediaItems[lightboxIdx].name}
                                style={{
                                    maxWidth: "100%",
                                    maxHeight: "72vh",
                                    width: "auto",
                                    height: "auto",
                                    objectFit: "contain",
                                    borderRadius: 12,
                                    boxShadow: "0 12px 36px rgba(0,0,0,0.45)"
                                }}
                            />
                            {mediaItems.length > 1 ? (
                                <button
                                    type="button"
                                    aria-label="Next media"
                                    onClick={() => setLightboxIdx(i => (i < mediaItems.length - 1 ? i + 1 : 0))}
                                    style={{
                                        position: "absolute",
                                        right: 0,
                                        top: "50%",
                                        transform: "translateY(-50%)",
                                        zIndex: 2,
                                        width: 40,
                                        height: 40,
                                        borderRadius: "50%",
                                        border: "1px solid rgba(255,255,255,0.3)",
                                        background: "rgba(13,27,52,0.75)",
                                        color: "#fff",
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        padding: 0,
                                    }}
                                >
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                         strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="9 18 15 12 9 6"/>
                                    </svg>
                                </button>
                            ) : null}
                        </div>
                    </div>
                ) : null}
                {showMobileSearch ? (
                    <div style={{
                        position: "absolute",
                        inset: 0,
                        background: "rgba(13,27,52,0.35)",
                        backdropFilter: "blur(2px)",
                        display: "grid",
                        placeItems: "start center",
                        zIndex: 30,
                        padding: 16,
                        paddingTop: 24
                    }}>
                        <div className="card"
                             style={{maxWidth: 340, width: "100%", padding: 16, boxShadow: "var(--shadow2)"}}>
                            <div style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: 10
                            }}>
                                <div style={{fontWeight: 700, fontSize: 14}}>Search in chat</div>
                                <button type="button" className="btn btn-ghost btn-sm" style={{padding: "2px 7px"}}
                                        onClick={() => setShowMobileSearch(false)}>✕
                                </button>
                            </div>
                            <input
                                className="i"
                                autoFocus
                                placeholder="Type to filter messages..."
                                value={threadSearch}
                                onChange={e => setThreadSearch(e.target.value)}
                            />
                            <div style={{display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12}}>
                                {threadSearch ? (
                                    <button type="button" className="btn btn-ghost btn-sm"
                                            onClick={() => setThreadSearch("")}>Clear</button>
                                ) : null}
                                <button type="button" className="btn btn-primary btn-sm"
                                        onClick={() => setShowMobileSearch(false)}>Done
                                </button>
                            </div>
                        </div>
                    </div>
                ) : null}
                {confirmDeleteId ? (
                    <div style={{
                        position: "absolute",
                        inset: 0,
                        background: "rgba(13,27,52,0.35)",
                        backdropFilter: "blur(2px)",
                        display: "grid",
                        placeItems: "center",
                        zIndex: 30,
                        padding: 16
                    }}>
                        <div className="card"
                             style={{maxWidth: 320, width: "100%", padding: 18, boxShadow: "var(--shadow2)"}}>
                            <div style={{fontWeight: 700, fontSize: 14.5, marginBottom: 6}}>Delete message?</div>
                            <div className="muted" style={{fontSize: 12.5, marginBottom: 16}}>Are you sure you want to
                                delete this message?
                            </div>
                            <div style={{display: "flex", justifyContent: "flex-end", gap: 8}}>
                                <button type="button" className="btn btn-ghost btn-sm"
                                        onClick={() => setConfirmDeleteId(null)}>Cancel
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={() => {
                                        const id = confirmDeleteId;
                                        setConfirmDeleteId(null);
                                        deleteMessage(id);
                                    }}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>

            {/* Right Pane: Details */}
            {(showInfo || isClosingInfo) && activeConv ? (
                <div className={`chat-info-wrapper${isClosingInfo ? " is-closing" : ""}`}>
                    <div className={`chat-info-pane ${isClosingInfo ? "scale-curtain-close" : "scale-curtain-open"}`}>
                        <div style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 10
                        }}>
                            <div style={{fontWeight: 700, fontSize: 13.5}}>Conversation details</div>
                            <button
                                className="btn btn-ghost btn-sm"
                                style={{padding: "2px 7px"}}
                                title="Close details"
                                aria-label="Close details"
                                onClick={closeInfoPane}
                            >
                                ✕
                            </button>
                        </div>
                        <div style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            textAlign: "center",
                            padding: "8px 0 14px",
                            borderBottom: "1px solid var(--border)",
                            marginBottom: 12
                        }}>
                            <div style={{position: "relative", width: 76, height: 76}}>
                                <div
                                    onClick={() => {
                                        const infoAvatar = activeConv.type === "group" ? activeConv.avatar : otherPeer?.avatar;
                                        if (infoAvatar) handlePreviewAvatar(infoAvatar, getConvTitle(activeConv));
                                    }}
                                    title={(activeConv.type === "group" ? activeConv.avatar : otherPeer?.avatar) ? "Preview photo" : undefined}
                                    style={{
                                        width: 76,
                                        height: 76,
                                        borderRadius: "50%",
                                        border: "2px solid #cbd5e1",
                                        background: activeConv.type === "group" ? (activeConv.avatar ? "#ffffff" : "var(--green)") : "var(--navy)",
                                        color: "#fff",
                                        display: "grid",
                                        placeItems: "center",
                                        fontWeight: 700,
                                        fontSize: 22,
                                        overflow: "hidden",
                                        boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
                                        cursor: (activeConv.type === "group" ? activeConv.avatar : otherPeer?.avatar) ? "pointer" : "default"
                                    }}
                                >
                                    {activeConv.type === "group" && activeConv.avatar ? (
                                        <img
                                            src={resolveMediaUrl(activeConv.avatar)}
                                            alt={getConvTitle(activeConv)}
                                            style={{
                                                width: "100%",
                                                height: "100%",
                                                objectFit: "cover",
                                                display: "block"
                                            }}
                                        />
                                    ) : activeConv.type !== "group" && otherPeer?.avatar ? (
                                        <img
                                            src={resolveMediaUrl(otherPeer.avatar)}
                                            alt={getConvTitle(activeConv)}
                                            style={{
                                                width: "100%",
                                                height: "100%",
                                                objectFit: "cover",
                                                display: "block"
                                            }}
                                        />
                                    ) : getConvTitle(activeConv).slice(0, 2).toUpperCase()}
                                </div>
                                {activeConv.type === "group" && isGroupAdmin ? (
                                    <div style={{marginTop: 8}}>
                                        {editingGroupName ? (
                                            <form onSubmit={handleSaveGroupName}
                                                  style={{display: "flex", gap: 6, alignItems: "center"}}>
                                                <input
                                                    className="i"
                                                    style={{fontSize: 12, padding: "4px 8px", flex: 1}}
                                                    value={groupNameDraft}
                                                    onChange={e => setGroupNameDraft(e.target.value)}
                                                    placeholder="Group name..."
                                                    maxLength={120}
                                                    autoFocus
                                                />
                                                <button type="submit" className="btn btn-primary btn-sm"
                                                        style={{padding: "4px 8px", fontSize: 11}}>Save
                                                </button>
                                                <button type="button" className="btn btn-ghost btn-sm"
                                                        style={{padding: "4px 8px", fontSize: 11}}
                                                        onClick={() => setEditingGroupName(false)}>Cancel
                                                </button>
                                            </form>
                                        ) : (
                                            <button
                                                type="button"
                                                className="btn btn-ghost btn-sm"
                                                style={{fontSize: 11.5, padding: "3px 8px"}}
                                                onClick={() => {
                                                    setGroupNameDraft(activeConv.name || "");
                                                    setEditingGroupName(true);
                                                }}
                                            >
                                                Edit group name
                                            </button>
                                        )}
                                    </div>
                                ) : null}
                                {canEditGroupPhoto ? (
                                    <>
                                        <input
                                            ref={groupAvatarInputRef}
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp,image/gif"
                                            style={{display: "none"}}
                                            onChange={handleGroupAvatarUpload}
                                        />
                                        <button
                                            type="button"
                                            title={isUploadingGroupAvatar ? "Uploading..." : (activeConv.avatar ? "Update group photo (max 3 MB)" : "Add group photo (max 3 MB)")}
                                            aria-label="Upload group photo"
                                            disabled={isUploadingGroupAvatar}
                                            onClick={() => groupAvatarInputRef.current?.click()}
                                            style={{
                                                position: "absolute",
                                                right: -2,
                                                bottom: -2,
                                                width: 28,
                                                height: 28,
                                                borderRadius: "50%",
                                                background: "#ffffff",
                                                border: "1.5px solid #cbd5e1",
                                                boxShadow: "0 2px 6px rgba(15, 23, 42, 0.14)",
                                                display: "grid",
                                                placeItems: "center",
                                                color: "#1d7cf2",
                                                cursor: isUploadingGroupAvatar ? "wait" : "pointer",
                                                padding: 0
                                            }}
                                        >
                                            <svg width="16" height="16" viewBox="0 0 24 24"
                                                 shapeRendering="geometricPrecision" fill="none" stroke="none">
                                                <path
                                                    d="M9 3L7.17 5H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2h-3.17L15 3H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z"
                                                    fill="#1d7cf2" stroke="none"/>
                                                <circle cx="12" cy="13" r="3" fill="#ffffff" stroke="none"/>
                                            </svg>
                                        </button>
                                    </>
                                ) : null}
                            </div>
                            <div style={{fontWeight: 700, fontSize: 14, marginTop: 8}}>{getConvTitle(activeConv)}</div>
                            {otherPeer?.designation ? (
                                <div className="muted"
                                     style={{fontSize: 11.5, marginTop: 2}}>{otherPeer.designation}</div>
                            ) : null}
                            <span
                                className="pill"
                                style={{
                                    marginTop: 6,
                                    borderRadius: 9999,
                                    fontSize: 10.5,
                                    fontWeight: 650,
                                    background: activeConv.type === "direct" && otherPeer && (onlineUserIds.has(Number(otherPeer.id)) || otherPeer.online) ? "var(--greenSoft)" : "var(--surface2)",
                                    color: activeConv.type === "direct" && otherPeer && (onlineUserIds.has(Number(otherPeer.id)) || otherPeer.online) ? "#3d7a24" : "var(--muted)"
                                }}
                            >
              {activeConv.type === "group" ? "Group Chat" : (otherPeer && (onlineUserIds.has(Number(otherPeer.id)) || otherPeer.online) ? "● Online" : "Offline")}
            </span>
                        </div>
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(4, 1fr)",
                            gap: 4,
                            marginBottom: 12,
                            background: "var(--surface2)",
                            padding: 4,
                            borderRadius: 10
                        }}>
                            {[
                                ["details", "Details", "info"],
                                ["media", "Media", "image"],
                                ["files", "Files", "file"],
                                ["links", "Links", "link"],
                            ].map(([k, lbl, ico]) => (
                                <button
                                    key={k}
                                    type="button"
                                    className="btn btn-sm"
                                    title={lbl}
                                    data-tip={lbl}
                                    aria-label={lbl}
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        height: 32,
                                        padding: "0 4px",
                                        borderRadius: 7,
                                        background: infoTab === k ? "#fff" : "transparent",
                                        color: infoTab === k ? "var(--navy)" : "var(--text2)",
                                        boxShadow: infoTab === k ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                                    }}
                                    onClick={() => setInfoTab(k)}
                                >
                                    <Icon name={ico}/>
                                </button>
                            ))}
                        </div>
                        {infoTab === "media" ? (() => {
                            const mediaMsgs = messages.filter(m => m.attachment_url && /\.(png|jpe?g|gif|webp|mp4|webm)(\?.*)?$/i.test(m.attachment_url) && !isAudioFile(m.attachment_url));
                            return mediaMsgs.length ? (
                                <div style={{display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8}}>
                                    {mediaMsgs.map(m => {
                                        const mediaUrl = resolveMediaUrl(m.attachment_url);
                                        return (
                                            <button
                                                key={m.id}
                                                type="button"
                                                onClick={() => openLightboxByMsgId(m.id)}
                                                style={{
                                                    background: "none",
                                                    padding: 0,
                                                    cursor: "pointer",
                                                    display: "block",
                                                    borderRadius: 8,
                                                    overflow: "hidden",
                                                    border: "1px solid var(--border2)"
                                                }}
                                            >
                                                <img src={mediaUrl} alt={getAttachmentName(m.attachment_url)} style={{
                                                    width: "100%",
                                                    height: 90,
                                                    objectFit: "cover",
                                                    display: "block"
                                                }}/>
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : <div className="muted" style={{fontSize: 12, textAlign: "center", padding: "16px 0"}}>No
                                shared media yet</div>;
                        })() : infoTab === "files" ? (() => {
                            const fileMsgs = messages.filter(m => m.attachment_url && !/\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(m.attachment_url));
                            return fileMsgs.length ? (
                                <div style={{display: "flex", flexDirection: "column", gap: 8}}>
                                    {fileMsgs.map(m => (
                                        <a key={m.id} href={resolveMediaUrl(m.attachment_url)} target="_blank"
                                           rel="noreferrer" style={{
                                            fontSize: 12,
                                            padding: "8px 10px",
                                            borderRadius: 8,
                                            background: "var(--surface2)",
                                            border: "1px solid var(--border2)",
                                            color: "var(--navy)",
                                            textDecoration: "none",
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 6,
                                            wordBreak: "break-word"
                                        }}>
                                            <span>{isAudioFile(m.attachment_url) ? "🎙️" : "📎"}</span>
                                            <span className="ellipsis">{getAttachmentName(m.attachment_url)}</span>
                                        </a>
                                    ))}
                                </div>
                            ) : <div className="muted" style={{fontSize: 12, textAlign: "center", padding: "16px 0"}}>No
                                shared files yet</div>;
                        })() : infoTab === "links" ? (() => {
                            const linkItems = [];
                            messages.forEach(m => {
                                const matches = (m.body || "").match(/https?:\/\/[^\s]+/gi);
                                if (matches) matches.forEach(url => linkItems.push({
                                    id: `${m.id}-${url}`,
                                    url,
                                    sender: m.sender_name
                                }));
                            });
                            return linkItems.length ? (
                                <div style={{display: "flex", flexDirection: "column", gap: 8}}>
                                    {linkItems.map(item => (
                                        <a key={item.id} href={item.url} target="_blank" rel="noreferrer" style={{
                                            fontSize: 12,
                                            padding: "8px 10px",
                                            borderRadius: 8,
                                            background: "var(--surface2)",
                                            border: "1px solid var(--border2)",
                                            color: "var(--navy)",
                                            textDecoration: "underline",
                                            wordBreak: "break-all"
                                        }}>
                                            {item.url}
                                        </a>
                                    ))}
                                </div>
                            ) : <div className="muted" style={{fontSize: 12, textAlign: "center", padding: "16px 0"}}>No
                                shared links yet</div>;
                        })() : (
                            <>
                                <div style={{
                                    display: "grid",
                                    gridTemplateColumns: "1fr 1fr",
                                    gap: 8,
                                    marginBottom: 14,
                                    textAlign: "center"
                                }}>
                                    <div style={{
                                        padding: 8,
                                        borderRadius: 10,
                                        background: "var(--surface2)",
                                        border: "1px solid var(--border2)"
                                    }}>
                                        <div className="muted" style={{fontSize: 10}}>Type</div>
                                        <b style={{fontSize: 12, textTransform: "capitalize"}}>{activeConv.type}</b>
                                    </div>
                                    <div style={{
                                        padding: 8,
                                        borderRadius: 10,
                                        background: "var(--surface2)",
                                        border: "1px solid var(--border2)"
                                    }}>
                                        <div className="muted" style={{fontSize: 10}}>Members</div>
                                        <b style={{fontSize: 12}}>{activeConv.participants?.length || 0}</b>
                                    </div>
                                </div>
                                <div style={{fontWeight: 700, fontSize: 12.5, marginBottom: 8}}>Participants</div>
                                <div style={{display: "flex", flexDirection: "column", gap: 6}}>
                                    {(activeConv.participants || []).map(p => (
                                        <div key={p.id} style={{
                                            fontSize: 12,
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "center",
                                            gap: 6
                                        }}>
                                            <span className="ellipsis">{p.name}</span>
                                            <div style={{display: "flex", alignItems: "center", gap: 6, flexShrink: 0}}>
                                                <span className="muted">{p.role}</span>
                                                {isGroupAdmin && Number(p.id) !== Number(currentUser?.id) ? (
                                                    <button
                                                        className="btn btn-ghost btn-sm"
                                                        style={{padding: "2px 6px", fontSize: 11, color: "var(--red)"}}
                                                        title="Remove member"
                                                        onClick={() => stackedConfirm(
                                                            "Remove member",
                                                            `Remove ${p.name || "this member"} from ${activeConv.name || "the group"}?`,
                                                            "Remove",
                                                            () => handleUpdateMember("remove", p.id)
                                                        )}
                                                    >
                                                        ✕
                                                    </button>
                                                ) : null}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                {isGroupAdmin ? (
                                    <div style={{marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)"}}>
                                        <div style={{fontWeight: 700, fontSize: 12, marginBottom: 6}}>Add members</div>
                                        <input
                                            className="i"
                                            style={{fontSize: 12, padding: "6px 8px", marginBottom: 6}}
                                            placeholder="Search users to add..."
                                            value={addMemberSearch}
                                            onChange={e => setAddMemberSearch(e.target.value)}
                                        />
                                        <div style={{
                                            maxHeight: 150,
                                            overflowY: "auto",
                                            border: "1px solid var(--border)",
                                            borderRadius: 8,
                                            marginBottom: 8
                                        }}>
                                            {(() => {
                                                const q = addMemberSearch.trim().toLowerCase();
                                                const available = teammates.filter(u =>
                                                    !(activeConv.participants || []).some(p => Number(p.id) === Number(u.id)) &&
                                                    (!q || (u.name || "").toLowerCase().includes(q) || (u.email || "").toLowerCase().includes(q))
                                                );
                                                if (!available.length) {
                                                    return (
                                                        <div className="muted"
                                                             style={{padding: 10, fontSize: 11.5, textAlign: "center"}}>
                                                            No matching users available
                                                        </div>
                                                    );
                                                }
                                                return available.map(u => {
                                                    const checked = addMemberIds.includes(u.id);
                                                    return (
                                                        <label
                                                            key={u.id}
                                                            className="clickable"
                                                            style={{
                                                                display: "flex",
                                                                alignItems: "center",
                                                                gap: 8,
                                                                padding: "6px 8px",
                                                                fontSize: 12,
                                                                borderBottom: "1px solid var(--border2)"
                                                            }}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() => setAddMemberIds(prev =>
                                                                    prev.includes(u.id) ? prev.filter(id => id !== u.id) : [...prev, u.id]
                                                                )}
                                                            />
                                                            <span className="ellipsis" style={{flex: 1}}>{u.name}</span>
                                                        </label>
                                                    );
                                                });
                                            })()}
                                        </div>
                                        <button
                                            type="button"
                                            className="btn btn-primary btn-sm"
                                            style={{width: "100%", justifyContent: "center", textAlign: "center"}}
                                            disabled={addMemberIds.length === 0}
                                            onClick={handleAddMultipleMembers}
                                        >
                                            {addMemberIds.length > 0 ? `Add Selected (${addMemberIds.length})` : "Add Selected"}
                                        </button>
                                    </div>
                                ) : null}
                            </>
                        )}
                    </div>
                </div>
            ) : null}

            {/* New Chat / Group Modal */}
            {showNewModal ? (
                <div className="overlay show stack2">
                    <div className="modal" style={{
                        maxWidth: 490,
                        borderRadius: 24,
                        padding: 0,
                        overflow: "hidden",
                        border: "1px solid rgba(226, 232, 240, 0.8)",
                        boxShadow: "0 24px 60px -15px rgba(15, 23, 42, 0.28), 0 8px 20px -8px rgba(15, 23, 42, 0.12)"
                    }}>
                        <div style={{
                            padding: "24px 24px 16px",
                            borderBottom: "1px solid #f1f5f9",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                            gap: 16
                        }}>
                            <div>
                                <h3 style={{
                                    margin: 0,
                                    fontSize: 20,
                                    lineHeight: "28px",
                                    fontWeight: 700,
                                    letterSpacing: "-0.015em",
                                    color: "#0b1736"
                                }}>New Conversation</h3>
                                <div style={{marginTop: 2, fontSize: 13.5, lineHeight: "20px", color: "#64748b"}}>
                                    Start a 1-on-1 chat or create a team group
                                </div>
                            </div>
                            <button
                                type="button"
                                aria-label="Close modal"
                                onClick={() => setShowNewModal(false)}
                                style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: 12,
                                    border: "1px solid rgba(226, 232, 240, 0.9)",
                                    background: "#fff",
                                    color: "#64748b",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    cursor: "pointer",
                                    flexShrink: 0
                                }}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                     strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18"/>
                                    <line x1="6" y1="6" x2="18" y2="18"/>
                                </svg>
                            </button>
                        </div>
                        <div style={{padding: "16px 24px 24px"}}>
                            <div className="neu-capsule-grid" role="group" aria-label="Conversation type">
                                <button
                                    type="button"
                                    aria-pressed={newTab === "direct"}
                                    className={`neu-capsule-btn ${newTab === "direct" ? "neu-capsule-raised" : "neu-capsule-recessed"}`}
                                    onClick={() => setNewTab("direct")}
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                                         aria-hidden="true">
                                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                                        <circle cx="12" cy="7" r="4"/>
                                    </svg>
                                    <span>Direct Chat</span>
                                </button>
                                <button
                                    type="button"
                                    aria-pressed={newTab === "group"}
                                    className={`neu-capsule-btn ${newTab === "group" ? "neu-capsule-raised" : "neu-capsule-recessed"}`}
                                    onClick={() => setNewTab("group")}
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                                         aria-hidden="true">
                                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                                        <circle cx="9" cy="7" r="4"/>
                                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                                        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                                    </svg>
                                    <span>Group Chat</span>
                                    {newTab === "group" && selectedMembers.length > 0 ? (
                                        <span className="neu-capsule-badge">{selectedMembers.length}</span>
                                    ) : null}
                                </button>
                            </div>
                            {newTab === "direct" ? (
                                <div style={{display: "flex", flexDirection: "column", gap: 10}}>
                                    <input
                                        className="i"
                                        placeholder="Search users by name or email..."
                                        value={directSearch}
                                        onChange={e => setDirectSearch(e.target.value)}
                                        style={{fontSize: 13}}
                                    />
                                    <div style={{
                                        height: 312,
                                        overflowY: "auto",
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: 6
                                    }}>
                                        {(() => {
                                            const q = directSearch.trim().toLowerCase();
                                            const list = q
                                                ? teammates.filter(u =>
                                                    (u.name || "").toLowerCase().includes(q) ||
                                                    (u.email || "").toLowerCase().includes(q) ||
                                                    (u.designation || "").toLowerCase().includes(q)
                                                )
                                                : teammates;
                                            if (!list.length) {
                                                return (
                                                    <div className="muted"
                                                         style={{padding: 16, textAlign: "center", fontSize: 12.5}}>
                                                        No matching users found.
                                                    </div>
                                                );
                                            }
                                            return list.map(u => {
                                                const isSel = selectedDirectUser === u.id;
                                                return (
                                                    <div
                                                        key={u.id}
                                                        className="clickable"
                                                        onClick={() => setSelectedDirectUser(prev => prev === u.id ? null : u.id)}
                                                        style={{
                                                            display: "flex",
                                                            alignItems: "center",
                                                            justifyContent: "space-between",
                                                            padding: "9px 12px",
                                                            borderRadius: 10,
                                                            border: isSel ? "1px solid #1049a9" : "1px solid var(--border2)",
                                                            background: isSel ? "rgba(231, 239, 252, 0.5)" : "transparent"
                                                        }}
                                                    >
                                                        <div style={{
                                                            display: "flex",
                                                            alignItems: "center",
                                                            gap: 10,
                                                            minWidth: 0
                                                        }}>
                                                            <div style={{
                                                                width: 36,
                                                                height: 36,
                                                                borderRadius: "50%",
                                                                background: "var(--navy)",
                                                                color: "#fff",
                                                                display: "grid",
                                                                placeItems: "center",
                                                                fontSize: 12,
                                                                fontWeight: 700,
                                                                overflow: "hidden",
                                                                flexShrink: 0
                                                            }}>
                                                                {u.avatar ? (
                                                                    <img src={resolveMediaUrl(u.avatar)}
                                                                         alt={u.name || ""} style={{
                                                                        width: "100%",
                                                                        height: "100%",
                                                                        objectFit: "cover"
                                                                    }}/>
                                                                ) : (u.name || "U").slice(0, 2).toUpperCase()}
                                                            </div>
                                                            <div style={{minWidth: 0}}>
                                                                <div style={{
                                                                    fontSize: 13,
                                                                    fontWeight: 600,
                                                                    color: "#0b1736"
                                                                }} className="ellipsis">{u.name}</div>
                                                                <div style={{
                                                                    display: "flex",
                                                                    alignItems: "center",
                                                                    gap: 6,
                                                                    fontSize: 11.5,
                                                                    color: "#64748b"
                                                                }}>
                                                        <span style={{
                                                            width: 7,
                                                            height: 7,
                                                            borderRadius: "50%",
                                                            background: u.online ? "#22c55e" : "#94a3b8",
                                                            display: "inline-block",
                                                            flexShrink: 0
                                                        }}/>
                                                                    <span className="ellipsis">
                                                            {u.online ? "Online" : "Offline"}{(u.designation || u.role) ? ` · ${u.designation || u.role}` : ""}
                                                        </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div style={{
                                                            width: 20,
                                                            height: 20,
                                                            borderRadius: "50%",
                                                            border: isSel ? "none" : "1.5px solid #cbd5e1",
                                                            background: isSel ? "#0b3d91" : "#fff",
                                                            color: "#fff",
                                                            display: "grid",
                                                            placeItems: "center",
                                                            flexShrink: 0
                                                        }}>
                                                            {isSel ? (
                                                                <svg width="12" height="12" viewBox="0 0 24 24"
                                                                     fill="none" stroke="currentColor" strokeWidth="3"
                                                                     strokeLinecap="round" strokeLinejoin="round">
                                                                    <polyline points="20 6 9 17 4 12"/>
                                                                </svg>
                                                            ) : null}
                                                        </div>
                                                    </div>
                                                );
                                            });
                                        })()}
                                    </div>
                                    <button
                                        type="button"
                                        disabled={!selectedDirectUser}
                                        onClick={() => selectedDirectUser && handleStartDirect(selectedDirectUser)}
                                        style={{
                                            width: "100%",
                                            height: 48,
                                            padding: "0 20px",
                                            borderRadius: 12,
                                            border: "none",
                                            background: selectedDirectUser ? "linear-gradient(to bottom, #1049a9, #0b3d91)" : "#cbd5e1",
                                            color: "#fff",
                                            fontSize: 14.5,
                                            fontWeight: 600,
                                            letterSpacing: "-0.01em",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            textAlign: "center",
                                            boxShadow: "0 1px 2px rgba(15, 23, 42, 0.08)",
                                            cursor: selectedDirectUser ? "pointer" : "not-allowed",
                                            fontFamily: "inherit"
                                        }}
                                    >
                                        {selectedDirectUser ? "Start Direct Chat" : "Start Chat"}
                                    </button>
                                </div>
                            ) : (
                                <form onSubmit={handleCreateGroup}
                                      style={{display: "flex", flexDirection: "column", gap: 10}}>
                                    {/* Search + Select visible / Clear All icon buttons */}
                                    <div style={{display: "flex", alignItems: "center", gap: 6}}>
                                        <input
                                            className="i"
                                            style={{flex: 1, fontSize: 12.5}}
                                            placeholder="Search contacts by name, role, or status..."
                                            value={groupMemberSearch}
                                            onChange={e => setGroupMemberSearch(e.target.value)}
                                        />
                                        <button
                                            type="button"
                                            title="Select visible"
                                            aria-label="Select visible"
                                            onClick={() => {
                                                const q = groupMemberSearch.trim().toLowerCase();
                                                const visible = teammates.filter(u =>
                                                    !q ||
                                                    (u.name || "").toLowerCase().includes(q) ||
                                                    (u.designation || u.role || "").toLowerCase().includes(q) ||
                                                    (u.online ? "online" : "offline").includes(q)
                                                );
                                                setSelectedMembers(prev => {
                                                    const next = [...prev];
                                                    for (const u of visible) {
                                                        if (next.length >= 50) {
                                                            showToast("You can add up to 50 members in a group.", "err");
                                                            break;
                                                        }
                                                        if (!next.includes(u.id)) next.push(u.id);
                                                    }
                                                    return next;
                                                });
                                            }}
                                            style={{
                                                width: 34,
                                                height: 34,
                                                borderRadius: 8,
                                                border: "1px solid var(--border)",
                                                background: "var(--surface2)",
                                                color: "#1d4ed8",
                                                display: "grid",
                                                placeItems: "center",
                                                cursor: "pointer",
                                                flexShrink: 0
                                            }}
                                        >
                                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                                                 stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
                                                 strokeLinejoin="round">
                                                <polyline points="9 11 12 14 22 4"/>
                                                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
                                            </svg>
                                        </button>
                                        <button
                                            type="button"
                                            title="Clear search"
                                            aria-label="Clear search"
                                            onClick={() => setGroupMemberSearch("")}
                                            style={{
                                                width: 34,
                                                height: 34,
                                                borderRadius: 8,
                                                border: "1px solid var(--border)",
                                                background: "var(--surface2)",
                                                color: "#64748b",
                                                display: "grid",
                                                placeItems: "center",
                                                cursor: "pointer",
                                                flexShrink: 0
                                            }}
                                        >
                                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                                                 stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
                                                 strokeLinejoin="round">
                                                <circle cx="12" cy="12" r="10"/>
                                                <line x1="15" y1="9" x2="9" y2="15"/>
                                                <line x1="9" y1="9" x2="15" y2="15"/>
                                            </svg>
                                        </button>
                                    </div>

                                    {/* Member rows */}
                                    <div style={{
                                        height: 260,
                                        overflowY: "auto",
                                        border: "1px solid var(--border)",
                                        borderRadius: 10
                                    }}>
                                        <div style={{
                                            padding: "8px 10px",
                                            borderBottom: "1px solid var(--border2)",
                                            position: "sticky",
                                            top: 0,
                                            background: "var(--surface)",
                                            zIndex: 1
                                        }}>
                                            <input className="i" placeholder="Group name..." value={groupName}
                                                   onChange={e => setGroupName(e.target.value)}
                                                   style={{fontSize: 12.5}}/>
                                        </div>
                                        {teammates
                                            .filter(u => {
                                                const q = groupMemberSearch.trim().toLowerCase();
                                                if (!q) return true;
                                                return (
                                                    (u.name || "").toLowerCase().includes(q) ||
                                                    (u.designation || u.role || "").toLowerCase().includes(q) ||
                                                    (u.online ? "online" : "offline").includes(q)
                                                );
                                            })
                                            .map(u => {
                                                const isSel = selectedMembers.includes(u.id);
                                                return (
                                                    <div
                                                        key={u.id}
                                                        onClick={() => {
                                                            setSelectedMembers(prev => {
                                                                if (prev.includes(u.id)) return prev.filter(id => id !== u.id);
                                                                if (prev.length >= 50) {
                                                                    showToast("You can add up to 50 members in a group.", "err");
                                                                    return prev;
                                                                }
                                                                return [...prev, u.id];
                                                            });
                                                        }}
                                                        style={{
                                                            display: "flex",
                                                            alignItems: "center",
                                                            gap: 10,
                                                            padding: "8px 10px",
                                                            cursor: "pointer",
                                                            background: isSel ? "#eff6ff" : "transparent",
                                                            borderBottom: "1px solid var(--border)"
                                                        }}
                                                    >
                                                        <div style={{
                                                            width: 32,
                                                            height: 32,
                                                            borderRadius: "50%",
                                                            background: "var(--navy)",
                                                            color: "#fff",
                                                            display: "grid",
                                                            placeItems: "center",
                                                            fontSize: 11,
                                                            fontWeight: 700,
                                                            overflow: "hidden",
                                                            flexShrink: 0
                                                        }}>
                                                            {u.avatar ? (
                                                                <img src={resolveMediaUrl(u.avatar)} alt={u.name || ""}
                                                                     style={{
                                                                         width: "100%",
                                                                         height: "100%",
                                                                         objectFit: "cover"
                                                                     }}/>
                                                            ) : (u.name || "U").slice(0, 2).toUpperCase()}
                                                        </div>
                                                        <div style={{minWidth: 0, flex: 1}}>
                                                            <div className="ellipsis"
                                                                 style={{fontSize: 12.5, fontWeight: 650}}>
                                                                {u.name}
                                                                {u.designation || u.role ? (
                                                                    <span className="muted"
                                                                          style={{fontWeight: 400}}> &bull; {u.designation || u.role}</span>
                                                                ) : null}
                                                            </div>
                                                            <div style={{
                                                                fontSize: 11,
                                                                fontWeight: 600,
                                                                color: u.online ? "#16a34a" : "#94a3b8"
                                                            }}>
                                                                &bull; {u.online ? "Online" : "Offline"}
                                                            </div>
                                                        </div>
                                                        <div
                                                            style={{
                                                                width: 18,
                                                                height: 18,
                                                                borderRadius: "50%",
                                                                display: "grid",
                                                                placeItems: "center",
                                                                fontSize: 11,
                                                                fontWeight: 700,
                                                                flexShrink: 0,
                                                                background: isSel ? "#1d4ed8" : "#ffffff",
                                                                color: "#ffffff",
                                                                border: isSel ? "none" : "1.5px solid #cbd5e1"
                                                            }}
                                                        >
                                                            {isSel ? "✓" : ""}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                    </div>

                                    {/* Selected Members Summary Tray */}
                                    <div style={{
                                        background: "#fff",
                                        border: "1px solid rgba(226, 232, 240, 0.9)",
                                        borderRadius: 12,
                                        padding: "10px 16px"
                                    }}>
                                        <div style={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "center",
                                            fontSize: 12,
                                            marginBottom: 0
                                        }}>
                                            <div style={{display: "flex", alignItems: "center", gap: 6}}>
                                                <span style={{fontSize: 13.5, fontWeight: 600, color: "#0b1736"}}>Selected Members: {selectedMembers.length} / 50</span>
                                                <div
                                                    style={{
                                                        position: "relative",
                                                        display: "inline-flex",
                                                        alignItems: "center"
                                                    }}
                                                    onMouseEnter={() => setShowSelectedPopover(true)}
                                                    onMouseLeave={() => setShowSelectedPopover(false)}
                                                >
                                                    <span
                                                        style={{
                                                            width: 16,
                                                            height: 16,
                                                            borderRadius: "50%",
                                                            background: "#e2e8f0",
                                                            color: "#475569",
                                                            fontSize: 10.5,
                                                            fontWeight: 700,
                                                            display: "inline-grid",
                                                            placeItems: "center",
                                                            cursor: "pointer"
                                                        }}
                                                        aria-label="View selected members"
                                                    >
                                                        i
                                                    </span>
                                                    {showSelectedPopover ? (
                                                        <div style={{
                                                            position: "absolute",
                                                            bottom: "100%",
                                                            left: 0,
                                                            paddingBottom: 8,
                                                            zIndex: 30
                                                        }}>
                                                            <div style={{
                                                                minWidth: 210,
                                                                maxWidth: 280,
                                                                maxHeight: 160,
                                                                overflowY: "auto",
                                                                background: "#fff",
                                                                border: "1px solid #cbd5e1",
                                                                borderRadius: 10,
                                                                padding: "8px 10px",
                                                                boxShadow: "0 10px 25px rgba(15, 23, 42, 0.16)",
                                                                fontSize: 12,
                                                                color: "#0b1736"
                                                            }}>
                                                                <div style={{
                                                                    fontWeight: 700,
                                                                    marginBottom: 4,
                                                                    color: "#475569",
                                                                    fontSize: 11
                                                                }}>
                                                                    Selected Users ({selectedMembers.length})
                                                                </div>
                                                                {selectedMembers.length === 0 ? (
                                                                    <div className="muted" style={{fontSize: 11.5}}>No
                                                                        members selected yet.</div>
                                                                ) : (
                                                                    <div style={{
                                                                        display: "flex",
                                                                        flexDirection: "column",
                                                                        gap: 3
                                                                    }}>
                                                                        {selectedMembers.map(id => {
                                                                            const member = teammates.find(u => u.id === id);
                                                                            return (
                                                                                <div key={id} className="ellipsis"
                                                                                     style={{fontSize: 12}}>
                                                                                    • {member?.name || `User #${id}`}
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ) : null}
                                                </div>
                                            </div>
                                            {selectedMembers.length > 0 ? (
                                                <button
                                                    type="button"
                                                    className="link"
                                                    style={{fontSize: 11.5}}
                                                    onClick={() => setSelectedMembers([])}
                                                >
                                                    Clear All
                                                </button>
                                            ) : null}
                                        </div>
                                    </div>
                                    <button
                                        type="submit"
                                        style={{
                                            width: "100%",
                                            height: 48,
                                            padding: "0 20px",
                                            borderRadius: 12,
                                            border: "none",
                                            background: "linear-gradient(to bottom, #1049a9, #0b3d91)",
                                            color: "#fff",
                                            fontSize: 14.5,
                                            fontWeight: 600,
                                            letterSpacing: "-0.01em",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            textAlign: "center",
                                            boxShadow: "0 1px 2px rgba(15, 23, 42, 0.08)",
                                            cursor: "pointer",
                                            fontFamily: "inherit"
                                        }}
                                    >
                                        Create Group
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
