import { ScrollMenu } from "@/components/category-menu";
import { useDesignStore } from "@/lib/design-store";

export function DepartmentList({
  selected,
  onSelect,
  editable = true,
  label = "Department",
}: {
  selected: string;
  onSelect: (name: string) => void;
  editable?: boolean;
  label?: string;
}) {
  const departments = useDesignStore((s) => s.departments);
  const addDepartment = useDesignStore((s) => s.addDepartment);
  const renameDepartment = useDesignStore((s) => s.renameDepartment);
  const deleteDepartment = useDesignStore((s) => s.deleteDepartment);
  const selectedId = departments.find((d) => d.name === selected)?.id ?? "";

  return (
    <ScrollMenu
      label={label}
      value={selectedId}
      items={departments}
      onChange={(id) => {
        const match = departments.find((d) => d.id === id);
        if (match) onSelect(match.name);
      }}
      onAdd={editable ? addDepartment : undefined}
      onRename={
        editable
          ? (id, name) => {
              const err = renameDepartment(id, name);
              if (!err) {
                const cur = departments.find((d) => d.id === id);
                if (cur && selected === cur.name) onSelect(name.trim());
              }
              return err;
            }
          : undefined
      }
      onDelete={
        editable
          ? (id) => {
              const cur = departments.find((d) => d.id === id);
              if (cur && selected === cur.name) {
                const next = departments.find((d) => d.id !== id);
                if (next) onSelect(next.name);
              }
              deleteDepartment(id);
            }
          : undefined
      }
      addLabel="Add department"
    />
  );
}
