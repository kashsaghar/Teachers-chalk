"use client";

type FieldSpec = { key: string; label: string; type: "text" | "textarea" | "number" };

export function ListFieldEditor({
  items,
  fields,
  newItemDefaults,
  onChange,
}: {
  items: Record<string, unknown>[];
  fields: FieldSpec[];
  newItemDefaults: Record<string, unknown>;
  onChange: (items: Record<string, unknown>[]) => void;
}) {
  const update = (index: number, key: string, value: unknown) => {
    onChange(items.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  };

  const remove = (index: number) => onChange(items.filter((_, i) => i !== index));

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const add = () => onChange([...items, { ...newItemDefaults }]);

  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="rounded-[16px] border border-line p-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {fields.map((field) =>
              field.type === "textarea" ? (
                <textarea
                  key={field.key}
                  rows={2}
                  placeholder={field.label}
                  value={item[field.key] == null ? "" : String(item[field.key])}
                  onChange={(e) => update(i, field.key, e.target.value)}
                  className="w-full rounded-[14px] border-[1.5px] border-line bg-white px-3 py-2 text-sm focus:border-forest focus:outline-none sm:col-span-2"
                />
              ) : (
                <input
                  key={field.key}
                  type={field.type === "number" ? "number" : "text"}
                  placeholder={field.label}
                  value={item[field.key] == null ? "" : String(item[field.key])}
                  onChange={(e) =>
                    update(
                      i,
                      field.key,
                      field.type === "number" ? (e.target.value === "" ? null : Number(e.target.value)) : e.target.value
                    )
                  }
                  className="min-h-10 rounded-full border-[1.5px] border-line bg-white px-3 py-1.5 text-sm focus:border-forest focus:outline-none"
                />
              )
            )}
          </div>
          <div className="mt-2 flex gap-3">
            <button type="button" onClick={() => move(i, -1)} className="text-xs font-semibold text-cocoa-muted hover:text-cocoa">
              ↑ Move up
            </button>
            <button type="button" onClick={() => move(i, 1)} className="text-xs font-semibold text-cocoa-muted hover:text-cocoa">
              ↓ Move down
            </button>
            <button type="button" onClick={() => remove(i)} className="text-xs font-semibold text-stamp hover:underline">
              Remove
            </button>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={add}
        className="rounded-full border border-line px-4 py-1.5 text-sm font-semibold text-cocoa hover:bg-sage-tint"
      >
        + Add item
      </button>
    </div>
  );
}
