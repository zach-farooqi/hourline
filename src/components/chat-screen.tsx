import { useMemo, useState } from "react";
import { Avatar } from "@/components/ui";
import { useDesignStore } from "@/lib/design-store";
import { cn } from "@/lib/utils";

export function ChatScreen() {
  const meId = useDesignStore((s) => s.meId);
  const chatId = useDesignStore((s) => s.chatId);
  const setChatId = useDesignStore((s) => s.setChatId);
  const messages = useDesignStore((s) => s.messages);
  const sendMessage = useDesignStore((s) => s.sendMessage);
  const people = useDesignStore((s) => s.people);
  const conversations = useDesignStore((s) => s.conversations);
  const companyName = useDesignStore((s) => s.companyName);
  const [draft, setDraft] = useState("");
  const convos = conversations;
  const thread = messages.filter((m) => m.conversationId === chatId);
  const active = convos.find((c) => c.id === chatId) ?? convos[0];
  const byId = useMemo(() => Object.fromEntries(people.map((p) => [p.id, p])), [people]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 pb-4">
      <header>
        <h1 className="font-display text-3xl font-medium tracking-tight">Chat</h1>
        <p className="text-sm text-muted">Text only. Company channel and direct messages.</p>
      </header>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {convos.map((c) => {
          const other = c.memberIds.find((id) => id !== meId);
          const p = other ? byId[other] : undefined;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setChatId(c.id)}
              className={cn(
                "flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 text-sm",
                c.id === chatId ? "bg-accent text-accent-fg" : "bg-surface text-fg",
              )}
            >
              {c.kind === "company" ? companyName : p?.name.split(" ")[0] ?? c.title}
            </button>
          );
        })}
      </div>
      <div className="flex min-h-[420px] flex-1 flex-col rounded-2xl bg-surface p-3 shadow-[0_0_0_1px_rgba(236,234,228,0.08)]">
        <p className="mb-3 text-xs text-muted">
          {active?.kind === "company" ? "Company" : active?.title}
        </p>
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto">
          {thread.map((m) => {
            const p = byId[m.senderId];
            const mine = m.senderId === meId;
            return (
              <div key={m.id} className={cn("flex gap-2", mine && "flex-row-reverse")}>
                <Avatar
                  initials={p?.initials ?? "?"}
                  tone={p?.tone ?? "#6f6c65"}
                  size="sm"
                  photoUrl={p?.photoUrl}
                />
                <div
                  className={cn(
                    "max-w-[75%] rounded-xl px-3 py-2",
                    mine ? "bg-accent text-accent-fg" : "bg-surface-2",
                  )}
                >
                  <p className="text-[11px] opacity-70">{p?.name}</p>
                  <p className="text-sm">{m.body}</p>
                </div>
              </div>
            );
          })}
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(draft);
            setDraft("");
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Message"
            className="h-11 min-w-0 flex-1 rounded-lg bg-surface-2 px-3 text-base"
          />
          <button
            type="submit"
            className="h-11 rounded-lg bg-accent px-4 text-sm font-medium text-accent-fg"
          >
            Send
          </button>
        </form>
      </div>
      <p className="text-xs text-faint">
        Directory: {people.length} people with name and photo. Hours stay private except Owner /
        Admin.
      </p>
    </div>
  );
}
