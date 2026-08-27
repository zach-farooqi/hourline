import { useState } from "react";
import { Camera } from "lucide-react";
import { Avatar, Button, Field, Input } from "@/components/ui";
import { DepartmentList } from "@/components/department-list";
import { useDesignStore } from "@/lib/design-store";
import { signOut } from "@/lib/auth/client";

export function ProfileScreen() {
  const meId = useDesignStore((s) => s.meId);
  const people = useDesignStore((s) => s.people);
  const requestAdmin = useDesignStore((s) => s.requestAdmin);
  const saveProfile = useDesignStore((s) => s.saveProfile);
  const person = people.find((p) => p.id === meId);
  const [name, setName] = useState(person?.name ?? "");
  const [department, setDepartment] = useState(person?.department ?? "Operations");
  const [photoUrl, setPhotoUrl] = useState(person?.photoUrl ?? null);
  const [saved, setSaved] = useState(false);
  if (!person) return null;

  function onPhoto(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 256;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const min = Math.min(img.width, img.height);
        const sx = (img.width - min) / 2;
        const sy = (img.height - min) / 2;
        ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
        const url = canvas.toDataURL("image/jpeg", 0.82);
        setPhotoUrl(url);
        saveProfile({ name, department, photoUrl: url });
        setSaved(true);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="flex flex-col gap-5 pb-8">
      <header>
        <h1 className="font-display text-3xl font-medium tracking-tight">Profile</h1>
        <p className="text-sm text-muted">Name and photo are what the team sees in chat.</p>
      </header>
      <div className="flex items-center gap-4">
        <div className="relative">
          <Avatar initials={person.initials} tone={person.tone} size="lg" photoUrl={photoUrl} />
          <label className="absolute -right-1 -bottom-1 grid size-11 cursor-pointer place-items-center rounded-full bg-accent text-accent-fg">
            <Camera className="size-4" />
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onPhoto(e.target.files?.[0])}
            />
          </label>
        </div>
        <div>
          <p className="font-medium">{person.name}</p>
          <p className="text-sm text-muted">{person.email}</p>
        </div>
      </div>
      <Field label="Display name">
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <DepartmentList selected={department} onSelect={setDepartment} editable={person.role !== "employee"} />
      {person.role === "employee" ? (
        person.deptRequested ? (
          <p className="text-xs text-muted">
            Requested {person.deptRequested}. Waiting on Owner or an Admin. You stay in {person.department} until they
            approve.
          </p>
        ) : department !== person.department ? (
          <p className="text-xs text-muted">Save profile to send this department change for Owner/Admin approval.</p>
        ) : (
          <p className="text-xs text-muted">Pick a department, then Save. Owner or Admin must approve the move.</p>
        )
      ) : null}
      <p className="text-xs text-muted">
        Role:{" "}
        {person.role === "owner" ? "Owner (CEO)" : person.role === "admin" ? "Admin" : "Employee"}
      </p>
      {person.role === "employee" ? (
        person.adminRequested ? (
          <p className="rounded-xl bg-surface px-4 py-3 text-sm text-muted">
            Admin request sent. Waiting on Owner or an Admin.
          </p>
        ) : (
          <Button variant="secondary" onClick={requestAdmin}>
            Request Admin access
          </Button>
        )
      ) : null}
      {person.role === "admin" ? (
        <p className="text-xs text-muted">
          You can invite people, assign work, and approve Admin requests. Owner stays unique.
        </p>
      ) : null}
      <Button
        onClick={() => {
          saveProfile({ name, department, photoUrl });
          setSaved(true);
        }}
      >
        {saved ? "Saved" : "Save profile"}
      </Button>
      <Button
        variant="secondary"
        onClick={() => {
          void signOut("/login").catch(() => undefined);
        }}
      >
        Sign out
      </Button>
    </div>
  );
}
