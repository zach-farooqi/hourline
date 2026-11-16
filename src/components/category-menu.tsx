import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDesignStore } from "@/lib/design-store";
import type { Category, CategoryKind, Status } from "@/lib/mock";

const MenuOpenCtx = createContext<{
  openKey: string | null;
  setOpenKey: (key: string | null) => void;
} | null>(null);

export function MenuOpenScope({ children }: { children: ReactNode }) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  return <MenuOpenCtx.Provider value={{ openKey, setOpenKey }}>{children}</MenuOpenCtx.Provider>;
}

export function ScrollMenu<T extends { id: string; name: string; builtin?: boolean }>({
  label,
  value,
  items,
  onChange,
  onAdd,
  onRename,
  onDelete,
  addLabel = "Add custom",
  renderMeta,
  addExtras,
  onSetKind,
}: {
  label: string;
  value: string;
  items: T[];
  onChange: (id: string) => void;
  onAdd?: (name: string) => string | null;
  onRename?: (id: string, name: string) => string | null;
  onDelete?: (id: string) => void;
  addLabel?: string;
  renderMeta?: (item: T) => string | undefined;
  addExtras?: ReactNode;
  onSetKind?: (id: string, kind: CategoryKind) => void;
}) {
  const menuKey = useId();
  const ctx = useContext(MenuOpenCtx);
  const [localOpen, setLocalOpen] = useState(false);
  const open = ctx ? ctx.openKey === menuKey : localOpen;
  function setOpen(next: boolean) {
    if (ctx) ctx.setOpenKey(next ? menuKey : ctx.openKey === menuKey ? null : ctx.openKey);
    else setLocalOpen(next);
  }
  const rootRef = useRef<HTMLDivElement>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [renameKind, setRenameKind] = useState<CategoryKind>("work");
  const [error, setError] = useState<string | null>(null);
  const selected = items.find((i) => i.id === value);

  function submitAdd() {
    if (!onAdd) return;
    const err = onAdd(draft);
    if (err) {
      setError(err);
      return;
    }
    setAdding(false);
    setDraft("");
    setError(null);
    setOpen(false);
  }

  function submitRename(id: string) {
    const err = onRename?.(id, renameDraft);
    if (err) setError(err);
    else {
      if (onSetKind) onSetKind(id, renameKind);
      setRenameId(null);
      setError(null);
    }
  }

  function cancelRename() {
    setRenameId(null);
    setRenameDraft("");
    setError(null);
  }

  useEffect(() => {
    if (!open) return;
    function onPtr(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPtr);
    return () => document.removeEventListener("pointerdown", onPtr);
  }, [open, menuKey]);

  return (
    <div className="relative" ref={rootRef}>
      {label ? (
        <span className="mb-1.5 block text-xs font-medium tracking-wide text-muted">
          {label}
        </span>
      ) : null}
      <button
        type="button"
        className="flex h-11 w-full items-center justify-between rounded-lg bg-surface-2 px-3 text-left text-sm shadow-[0_0_0_1px_rgba(236,234,228,0.12)]"
        onClick={() => setOpen(!open)}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate">{selected?.name ?? "Select"}</span>
          {selected && renderMeta?.(selected) ? (
            <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[11px] capitalize text-muted">
              {renderMeta(selected)}
            </span>
          ) : null}
        </span>
        <span className="text-faint">{open ? "–" : "+"}</span>
      </button>
      {open ? (
        <div className="absolute z-40 mt-2 max-h-72 w-full overflow-y-auto rounded-xl bg-surface-2 p-1 shadow-[0_0_0_1px_rgba(236,234,228,0.16),0_16px_40px_rgba(0,0,0,0.4)]">
          {items.map((item) => (
            <div
              key={item.id}
              className={cn(
                "flex min-h-11 items-center gap-1 rounded-lg px-2",
                item.id === value && "bg-surface",
              )}
            >
              {renameId === item.id ? (
                <div className="flex w-full flex-col gap-1 py-1">
                  <div className="flex min-h-11 w-full items-center gap-1">
                    <input
                      autoFocus
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      className="h-9 min-w-0 flex-1 rounded-md bg-surface px-2 text-sm"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          submitRename(item.id);
                        }
                        if (e.key === "Escape") {
                          e.preventDefault();
                          cancelRename();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="h-11 px-2 text-xs"
                      onClick={() => submitRename(item.id)}
                    >
                      Save
                    </button>
                    <button type="button" className="h-11 px-2 text-xs text-muted" onClick={cancelRename}>
                      Cancel
                    </button>
                  </div>
                  {onSetKind ? (
                    <div className="grid grid-cols-2 gap-1 pb-1 sm:grid-cols-3 lg:grid-cols-5">
                      {(["work", "personal", "break", "travel", "delivery"] as const).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setRenameKind(k)}
                          className={cn(
                            "h-8 flex-1 rounded-md text-[11px] capitalize",
                            renameKind === k ? "bg-accent text-accent-fg" : "bg-surface text-muted",
                          )}
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm"
                    onClick={() => {
                      onChange(item.id);
                      setOpen(false);
                    }}
                  >
                    {item.id === value ? (
                      <Check className="size-3.5 shrink-0 text-muted" />
                    ) : (
                      <span className="size-3.5 shrink-0" />
                    )}
                    <span className="truncate">{item.name}</span>
                    {renderMeta?.(item) ? (
                      <span className="ml-auto text-[11px] text-faint">
                        {renderMeta(item)}
                      </span>
                    ) : null}
                  </button>
                  {!item.builtin ? (
                    <span className="flex shrink-0">
                      <button
                        type="button"
                        className="grid size-11 place-items-center text-muted"
                        aria-label="Rename"
                        onClick={() => {
                          setRenameId(item.id);
                          setRenameDraft(item.name);
                          const k = "kind" in item ? (item as { kind?: CategoryKind }).kind : undefined;
                          setRenameKind(
                            k === "personal" || k === "break" || k === "work" || k === "travel" || k === "delivery" ? k : "work",
                          );
                          setError(null);
                        }}
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        className="grid size-11 place-items-center text-muted"
                        aria-label="Delete"
                        onClick={() => onDelete?.(item.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </span>
                  ) : null}
                </>
              )}
            </div>
          ))}
          {onAdd ? (
            adding ? (
              <div className="flex flex-col gap-1 px-2 py-1">
                <div className="flex min-h-11 items-center gap-1">
                  <input
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Name"
                    className="h-9 min-w-0 flex-1 rounded-md bg-surface px-2 text-sm"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        submitAdd();
                      }
                      if (e.key === "Escape") {
                        e.preventDefault();
                        setAdding(false);
                        setDraft("");
                        setError(null);
                      }
                    }}
                  />
                  <button type="button" className="h-11 px-2 text-xs" onClick={submitAdd}>
                    Add
                  </button>
                  <button
                    type="button"
                    className="h-11 px-2 text-xs text-muted"
                    onClick={() => {
                      setAdding(false);
                      setDraft("");
                      setError(null);
                    }}
                  >
                    Cancel
                  </button>
                </div>
                {addExtras}
              </div>
            ) : (
              <button
                type="button"
                className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-sm text-muted"
                onClick={() => {
                  setAdding(true);
                  setError(null);
                }}
              >
                <Plus className="size-3.5" />
                {addLabel}
              </button>
            )
          ) : null}
          {error ? <p className="px-2 pb-2 text-[11px] text-danger">{error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

export function CategoryMenu({
  value,
  items,
  onChange,
  onAdd,
  onRename,
  onDelete,
}: {
  value: string;
  items: Category[];
  onChange: (id: string) => void;
  onAdd: (name: string, kind: CategoryKind) => string | null;
  onRename: (id: string, name: string) => string | null;
  onDelete: (id: string) => void;
}) {
  const [kind, setKind] = useState<CategoryKind>("work");
  const setCategoryKind = useDesignStore((s) => s.setCategoryKind);
  return (
    <div>
      <ScrollMenu
        label="Category"
        value={value}
        items={items}
        onChange={onChange}
        onAdd={(name) => {
          const err = onAdd(name, kind);
          if (err) return err;
          const created = useDesignStore
            .getState()
            .categories.find((c) => c.name.toLowerCase() === name.trim().toLowerCase());
          if (created) onChange(created.id);
          return null;
        }}
        onRename={onRename}
        onDelete={onDelete}
        onSetKind={setCategoryKind}
        addLabel="Add custom"
        renderMeta={(c) => c.kind}
        addExtras={
          <div className="pb-1">
            <p className="mb-1 text-[11px] text-faint">Type for this new category</p>
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-5">
              {(["work", "personal", "break", "travel", "delivery"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={cn(
                    "h-9 flex-1 rounded-md text-[11px] capitalize",
                    kind === k ? "bg-accent text-accent-fg" : "bg-surface text-muted",
                  )}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        }
      />
    </div>
  );
}

export function StatusMenu({
  value,
  items,
  onChange,
  onAdd,
  onRename,
  onDelete,
}: {
  value: string;
  items: Status[];
  onChange: (id: string) => void;
  onAdd: (name: string) => string | null;
  onRename: (id: string, name: string) => string | null;
  onDelete: (id: string) => void;
}) {
  return (
    <ScrollMenu
      label="Status"
      value={value}
      items={items}
      onChange={onChange}
      onAdd={onAdd}
      onRename={onRename}
      onDelete={onDelete}
    />
  );
}
