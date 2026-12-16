/** Python's syntax errors, in words for someone who started writing code this week. */
export interface PythonSyntaxError {
  kind: string;
  msg: string;
  line: number;
  offset?: number;
  text?: string;
}

export function plainPythonError(error: PythonSyntaxError): string {
  const { line, msg } = error;
  const block = msg.match(/expected an indented block after .* on line (\d+)/);
  if (block) {
    return `Line ${line}: Python expected this line to be indented (to start with spaces), because it belongs to line ${block[1]} above it.`;
  }
  if (msg === "unexpected indent") {
    return `Line ${line} starts with spaces Python didn't expect. Line it up with the line above it.`;
  }
  if (msg.startsWith("unindent does not match")) {
    return `Line ${line} doesn't line up with the lines above it. Use 4 spaces for each level of indenting.`;
  }
  if (msg.startsWith("expected ':'")) return `Line ${line} needs a colon (:) at the end.`;
  if (msg.includes("was never closed")) return `Line ${line}: a bracket opened on this line is never closed.`;
  if (msg.startsWith("unterminated string") || msg.startsWith("unterminated triple-quoted")) {
    return `Line ${line}: a quote opened on this line is never closed.`;
  }
  if (msg.startsWith("unmatched")) return `Line ${line} closes a bracket that was never opened.`;
  if (msg.includes("Perhaps you forgot a comma")) return `Line ${line}: Python thinks a comma is missing between two values.`;
  return `Line ${line}: Python couldn't read this line (${msg}). Check for a missing bracket, quote, comma or colon.`;
}
