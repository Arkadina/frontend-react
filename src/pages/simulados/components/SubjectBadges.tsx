type SubjectBadgesProps = {
  subjects: string[];
  /** Quantas mostrar antes de resumir em "+N". */
  max?: number;
};

export default function SubjectBadges({ subjects, max }: SubjectBadgesProps) {
  if (!subjects?.length) return null;

  const visible = max ? subjects.slice(0, max) : subjects;
  const hidden = subjects.slice(visible.length);
  const className = "rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground";

  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Matérias">
      {visible.map((subject) => (
        <li key={subject} className={className}>
          {subject}
        </li>
      ))}
      {hidden.length > 0 && (
        <li className={className} title={hidden.join(", ")}>
          +{hidden.length}
        </li>
      )}
    </ul>
  );
}
