import React, { useRef, useState } from "react";

interface Props {
  onImport: (domains: string[]) => void;
}

export function FileImport({ onImport }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && !l.startsWith("#"));
      onImport(lines);
      setFeedback(`Imported ${lines.length} line${lines.length !== 1 ? "s" : ""}.`);
      // Reset the file input so the same file can be re-imported after edits
      if (fileRef.current) fileRef.current.value = "";
    };
    reader.readAsText(file);
  };

  return (
    <div className="import-row">
      <button
        className="btn btn-secondary"
        onClick={() => fileRef.current?.click()}
      >
        Import from .txt
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".txt,text/plain"
        style={{ display: "none" }}
        onChange={handleFile}
      />
      {feedback ? (
        <span className="import-info" style={{ color: "var(--success)" }}>
          {feedback}
        </span>
      ) : (
        <span className="import-info">One domain per line, # lines are ignored.</span>
      )}
    </div>
  );
}
