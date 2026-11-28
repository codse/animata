import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

function CodeCell({ children }: { children: ReactNode }) {
  if (children == null || children === "" || children === "—" || children === "-") {
    return <span className="text-muted-foreground">—</span>;
  }

  return <code>{children}</code>;
}

export interface PropsTableRowProps {
  /** Prop name as exported from the component (no backticks). */
  prop: string;
  /** Type expression as shown in docs (no backticks). */
  type: string;
  /** Default value as shown in docs; omit or use — when none. */
  default?: string;
  /** When true, shows a Required badge instead of a default cell emphasis. */
  required?: boolean;
  children?: ReactNode;
  className?: string;
}

export function PropsTableRow({
  prop,
  type,
  default: defaultValue,
  required,
  children,
  className,
}: PropsTableRowProps) {
  return (
    <tr className={className}>
      <th scope="row" data-cell="prop">
        <CodeCell>{prop}</CodeCell>
      </th>
      <td data-cell="type">
        <CodeCell>{type}</CodeCell>
      </td>
      <td data-cell="default">
        {required ? (
          <span data-required="">Required</span>
        ) : (
          <CodeCell>{defaultValue ?? "—"}</CodeCell>
        )}
      </td>
      <td data-cell="description">{children}</td>
    </tr>
  );
}

export interface PropsTableProps {
  children: ReactNode;
  /** Optional subheading above the table (e.g. compound part name). */
  title?: string;
  className?: string;
}

export function PropsTable({ children, title, className }: PropsTableProps) {
  return (
    <figure className={cn("my-6", className)}>
      {title ? (
        <figcaption className="mb-3 font-heading text-base font-semibold tracking-tight text-foreground">
          {title}
        </figcaption>
      ) : null}
      <div className="code-window props-window">
        <table>
          <caption className="sr-only">{title ? `${title} props` : "Component props"}</caption>
          <thead>
            <tr>
              <th scope="col">Prop</th>
              <th scope="col">Type</th>
              <th scope="col">Default</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </figure>
  );
}

PropsTable.Row = PropsTableRow;
