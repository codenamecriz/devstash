"use client";

import { useState } from "react";
import Editor, { type BeforeMount, type EditorProps, type OnMount } from "@monaco-editor/react";
import { Copy } from "lucide-react";

import { copyToClipboard } from "@/lib/clipboard";
import { getEditorLanguage } from "@/lib/editor-language";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const THEME = "devstash-dark";
const LINE_HEIGHT = 20;
const PADDING = 12;
const MAX_HEIGHT = 400;
// Room to click into while the editor is still empty
const MIN_EDIT_HEIGHT = 160;

const BASE_OPTIONS: EditorProps["options"] = {
  automaticLayout: true,
  // Popups would be cut off inside the dialog and drawer, and snippets are rarely complete programs
  contextmenu: false,
  hover: { enabled: "off" },
  parameterHints: { enabled: false },
  quickSuggestions: false,
  suggestOnTriggerCharacters: false,
  renderValidationDecorations: "off",
  fixedOverflowWidgets: false,
  folding: false,
  fontFamily: "var(--font-geist-mono), monospace",
  fontSize: 13,
  lineHeight: LINE_HEIGHT,
  lineNumbersMinChars: 3,
  minimap: { enabled: false },
  overviewRulerBorder: false,
  overviewRulerLanes: 0,
  padding: { top: PADDING, bottom: PADDING },
  renderLineHighlight: "none",
  scrollBeyondLastLine: false,
  scrollbar: {
    // Lets the drawer or dialog scroll once the editor reaches its end
    alwaysConsumeMouseWheel: false,
    horizontalScrollbarSize: 8,
    verticalScrollbarSize: 8,
    useShadows: false,
  },
  stickyScroll: { enabled: false },
  tabSize: 2,
};

// Monaco only takes hex colors; these match the dark tokens in globals.css
const defineTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme(THEME, {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#09090b",
      "editorLineNumber.foreground": "#52525b",
      "editorLineNumber.activeForeground": "#a1a1aa",
      "editor.selectionBackground": "#3f3f46",
      "editorWidget.background": "#18181b",
      "editorWidget.border": "#27272a",
      focusBorder: "#00000000",
      "scrollbarSlider.background": "#27272a",
      "scrollbarSlider.hoverBackground": "#3f3f46",
      "scrollbarSlider.activeBackground": "#52525b",
    },
  });
};

function clampHeight(contentHeight: number, readOnly: boolean) {
  return Math.min(Math.max(contentHeight, readOnly ? 0 : MIN_EDIT_HEIGHT), MAX_HEIGHT);
}

interface CodeEditorProps {
  // While editing, only the initial value is used; remount to replace the text
  value: string;
  language?: string | null;
  // Without onChange the editor is read-only
  onChange?: (value: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
}

export function CodeEditor({
  value,
  language,
  onChange,
  disabled = false,
  ariaLabel = "Content",
}: CodeEditorProps) {
  const isDisplay = !onChange;
  // Estimated from the line count until Monaco reports the real height
  const [contentHeight, setContentHeight] = useState(
    () => value.split("\n").length * LINE_HEIGHT + PADDING * 2
  );

  const handleMount: OnMount = (editor, monaco) => {
    // New models use CRLF on Windows; stored content uses LF
    editor.getModel()?.setEOL(monaco.editor.EndOfLineSequence.LF);
    setContentHeight(editor.getContentHeight());
    editor.onDidContentSizeChange((event) => setContentHeight(event.contentHeight));
    // Character widths measured before the font has loaded would misplace the cursor
    void document.fonts.ready.then(() => monaco.editor.remeasureFonts());
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border bg-card",
        !isDisplay &&
          "border-input focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        disabled && "opacity-50"
      )}
    >
      <div className="flex items-center gap-2 border-b bg-muted/40 py-1 pr-1 pl-3">
        <div className="flex gap-1.5" aria-hidden>
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
        </div>
        <span className="ml-auto min-w-0 truncate font-mono text-xs text-muted-foreground">
          {language?.trim() || "plain text"}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Copy code"
          disabled={!value}
          onClick={() => copyToClipboard(value)}
        >
          <Copy />
        </Button>
      </div>
      <Editor
        className="[&_.slider]:rounded-full"
        height={clampHeight(contentHeight, isDisplay)}
        theme={THEME}
        language={getEditorLanguage(language)}
        // While editing, Monaco owns the text: passing value back drops characters typed quickly
        {...(isDisplay ? { value } : { defaultValue: value })}
        onChange={(next) => onChange?.(next ?? "")}
        beforeMount={defineTheme}
        onMount={handleMount}
        loading={<LoadingCode value={value} />}
        options={{
          ...BASE_OPTIONS,
          ariaLabel,
          readOnly: isDisplay || disabled,
          // Tab indents while editing (Ctrl+M switches that off) and moves on otherwise
          tabFocusMode: isDisplay,
        }}
      />
    </div>
  );
}

// Keeps the code readable while Monaco loads, or if it can't be loaded
function LoadingCode({ value }: { value: string }) {
  return (
    <pre className="size-full overflow-auto px-4 py-3 font-mono text-[13px] leading-5 text-muted-foreground">
      {value}
    </pre>
  );
}
