import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "./CodeBlock";
import { OsTabs } from "./OsTabs";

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
  pre({ children }) {
    return <CodeBlock>{children}</CodeBlock>;
  },
  table({ children }) {
    return (
      <div className="table-wrap">
        <table>{children}</table>
      </div>
    );
  },
};

/** A powershell block followed directly by a bash block: the same commands for Windows and macOS. */
const OS_PAIR = /```powershell\n([\s\S]*?)```\s*\n```bash\n([\s\S]*?)```/g;

type Part = { md: string } | { windows: string; macos: string };

function split(text: string): Part[] {
  const parts: Part[] = [];
  let last = 0;
  for (const m of text.matchAll(OS_PAIR)) {
    if (m.index > last) parts.push({ md: text.slice(last, m.index) });
    parts.push({ windows: m[1], macos: m[2] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ md: text.slice(last) });
  return parts;
}

/** Renders lesson Markdown (GitHub-flavoured: tables, task lists). Server component. */
export function Markdown({ text }: { text: string }) {
  return split(text).map((part, i) =>
    "md" in part ? (
      <ReactMarkdown key={i} remarkPlugins={[remarkGfm]} components={components}>
        {part.md}
      </ReactMarkdown>
    ) : (
      <OsTabs key={i} windows={part.windows} macos={part.macos} />
    ),
  );
}
