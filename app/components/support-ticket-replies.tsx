"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { firestore } from "../lib/firebase/client";

type Reply = { id: string; text?: string; senderRole?: string; createdAt?: { toDate?: () => Date } };

export function SupportTicketReplies({ ticketId }: { ticketId: string }) {
  const [replies, setReplies] = useState<Reply[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!firestore || !ticketId) return;
    return onSnapshot(
      query(collection(firestore, "supportTickets", ticketId, "replies"), orderBy("createdAt", "asc")),
      snapshot => { setReplies(snapshot.docs.map(item => ({ id: item.id, ...item.data() } as Reply))); setError(""); },
      () => setError("تعذر تحميل ردود فريق الدعم.")
    );
  }, [ticketId]);
  return <details className="support-ticket-replies">
    <summary>ردود فريق الدعم ({replies.length})</summary>
    {error ? <p role="alert">{error}</p> : replies.length ? replies.map(reply => <article className="support-message" key={reply.id}>
      <small>{reply.senderRole === "admin" ? "فريق الإدارة" : "مشارك"}</small>
      <p>{reply.text}</p>
      <small>{reply.createdAt?.toDate?.().toLocaleString("ar-SA") || ""}</small>
    </article>) : <p>لم يصل رد من الإدارة بعد.</p>}
  </details>;
}
