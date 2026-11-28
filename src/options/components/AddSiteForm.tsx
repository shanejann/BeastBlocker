import React, { useState } from "react";

interface Props {
  onAdd: (domain: string) => void;
}

export function AddSiteForm({ onAdd }: Props) {
  const [value, setValue] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    onAdd(value.trim());
    setValue("");
  };

  return (
    <form className="add-row" onSubmit={handleSubmit}>
      <input
        className="text-input"
        type="text"
        placeholder="e.g. reddit.com"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        spellCheck={false}
        autoComplete="off"
      />
      <button className="btn btn-primary" type="submit" disabled={!value.trim()}>
        Add Site
      </button>
    </form>
  );
}
