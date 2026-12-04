import { formatIssue, type FormatIssue } from '@mailsmith/core';

/** Validation errors grouped by file (import) or for one template (editor). */
export function IssueList({
  title,
  groups,
}: {
  title: string;
  groups: { name?: string; issues: readonly FormatIssue[] }[];
}) {
  return (
    <div
      role="alert"
      className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border p-4 text-sm"
    >
      <p className="font-medium">{title}</p>
      {groups.map((group, index) => (
        <div key={`${group.name ?? ''}-${index}`} className="mt-2">
          {group.name && <p className="font-medium">{group.name}</p>}
          <ul className="list-disc pl-5">
            {group.issues.map((issue, i) => (
              <li key={i} className="break-words">
                {formatIssue(issue)}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
