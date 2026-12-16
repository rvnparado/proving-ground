"use client";

/**
 * A Python code editor (CodeMirror 6): line numbers, syntax colours, Tab indents.
 * Keyboard users leave it with Esc then Tab, as the hint under it says.
 */
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { Compartment, EditorState } from "@codemirror/state";
import { drawSelection, EditorView, highlightActiveLine, keymap, lineNumbers } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { useEffect, useRef } from "react";

const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword, tags.moduleKeyword], color: "#c4a7ff" },
  { tag: [tags.string, tags.special(tags.string)], color: "#9be8b8" },
  { tag: tags.comment, color: "#7d8bb3", fontStyle: "italic" },
  { tag: [tags.number, tags.bool, tags.null], color: "#f7b84b" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: "#7cc4ff" },
  { tag: tags.definition(tags.variableName), color: "#7cc4ff" },
]);

const theme = EditorView.theme(
  {
    "&": { backgroundColor: "#0d1530", color: "#e7ecfa", fontSize: "0.85rem" },
    ".cm-content": { fontFamily: "var(--font-mono)", padding: "0.75rem 0", caretColor: "#3ee6a8" },
    ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.6" },
    ".cm-gutters": { backgroundColor: "#0d1530", color: "#5d6a93", border: "none", borderRight: "1px solid rgb(155 175 240 / 0.16)" },
    ".cm-activeLine": { backgroundColor: "rgb(255 255 255 / 0.03)" },
    ".cm-activeLineGutter": { backgroundColor: "transparent", color: "#9aa6cb" },
    "&.cm-focused": { outline: "none" },
    "&.cm-focused .cm-cursor": { borderLeftColor: "#3ee6a8" },
    ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": { backgroundColor: "rgb(62 230 168 / 0.22) !important" },
  },
  { dark: true },
);

export function CodeEditor({
  value,
  onChange,
  label,
  testId,
  readOnly,
}: {
  value: string;
  onChange(value: string): void;
  label: string;
  testId: string;
  readOnly: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const editable = useRef(new Compartment());
  const changeRef = useRef(onChange);
  useEffect(() => {
    changeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!host.current) return;
    const editor = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          history(),
          drawSelection(),
          highlightActiveLine(),
          indentOnInput(),
          bracketMatching(),
          indentUnit.of("    "),
          EditorState.tabSize.of(4),
          python(),
          syntaxHighlighting(highlight),
          theme,
          keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap]),
          editable.current.of(EditorView.editable.of(!readOnly)),
          EditorView.contentAttributes.of({ "aria-label": label, "data-testid": testId, spellcheck: "false" }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) changeRef.current(update.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
    // The editor is created once; later value changes arrive through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset code (or a value restored from storage) replaces the document.
  useEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
    }
  }, [value]);

  useEffect(() => {
    view.current?.dispatch({ effects: editable.current.reconfigure(EditorView.editable.of(!readOnly)) });
  }, [readOnly]);

  return <div ref={host} className="code-editor" />;
}
