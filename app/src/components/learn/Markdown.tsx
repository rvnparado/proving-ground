import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

function slug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "link"
  );
}

function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) {
    return textOf((node as { props: { children?: React.ReactNode } }).props.children);
  }
  return "";
}

const components: Components = {
  a({ href = "", children }) {
    const testId = `lesson-link-${slug(textOf(children))}`;
    if (href.startsWith("/")) {
      return (
        <Link href={href} data-testid={testId}>
          {children}
        </Link>
      );
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" data-testid={testId}>
        {children}
      </a>
    );
  },
  input(props) {
    // GitHub-style "- [ ]" checklists render as read-only checkboxes.
    return <input {...props} aria-label="Checklist item" data-testid="lesson-checklist-item" />;
  },
  table({ children }) {
    return (
      <div className="table-wrap">
        <table>{children}</table>
      </div>
    );
  },
};

/** Renders lesson Markdown (GitHub-flavoured: tables, task lists). Server component. */
export function Markdown({ text }: { text: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {text}
    </ReactMarkdown>
  );
}
