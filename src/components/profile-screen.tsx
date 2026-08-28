import { useState } from "react";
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
  const [saved, setSaved] = useState(false);
  if (!person) return null;

  return (
    <div className="flex flex-col gap-5 pb-8">
      <header>
        <h1 className="font-display text-3xl font-medium tracking-tight">Profile</h1>
        <p className="text-sm text-muted">The team sees your name and initials.</p>
      </header>
      <div className="flex items-center gap-4">
        <Avatar initials={person.initials} tone={person.tone} size="lg" />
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
          saveProfile({ name, department });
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
