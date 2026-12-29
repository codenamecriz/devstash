"use client";

import Markdown, { type Components, type ExtraProps } from "react-markdown";
import { Copy } from "lucide-react";
import remarkGfm from "remark-gfm";

import { copyToClipboard } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

const REMARK_PLUGINS = [remarkGfm];
const COMPONENTS: Components = { a: MarkdownLink };

interface MarkdownEditorProps {
  value: string;
  // Without onChange the editor is read-only and only shows the preview
  onChange?: (value: string) => void;
  disabled?: boolean;
  // Set on the textarea, for a label's htmlFor
  id?: string;
}

export function MarkdownEditor({ value, onChange, disabled = false, id }: MarkdownEditorProps) {
  const isEditable = Boolean(onChange);

  return (
    <Tabs
      defaultValue={isEditable ? "write" : "preview"}
      className={cn(
        "gap-0 overflow-hidden rounded-lg border bg-[#1e1e1e]",
        isEditable &&
          "border-input focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        disabled && "opacity-50"
      )}
    >
      <div className="flex items-center justify-between border-b bg-[#2d2d2d] p-1">
        <TabsList className="bg-transparent p-0 group-data-horizontal/tabs:h-7">
          {isEditable && <TabsTrigger value="write">Write</TabsTrigger>}
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Copy content"
          disabled={!value}
          onClick={() => copyToClipboard(value)}
        >
          <Copy />
        </Button>
      </div>
      {isEditable && (
        // Stays mounted so undo history survives a look at the preview
        <TabsContent value="write" keepMounted>
          <Textarea
            id={id}
            value={value}
            onChange={(event) => onChange?.(event.target.value)}
            disabled={disabled}
            spellCheck={false}
            className="max-h-100 min-h-40 resize-none rounded-none border-0 px-4 py-3 font-mono focus-visible:ring-0 disabled:opacity-100 md:text-[13px] dark:bg-transparent dark:disabled:bg-transparent"
          />
        </TabsContent>
      )}
      <TabsContent
        value="preview"
        className={cn("max-h-100 overflow-y-auto px-4 py-3", isEditable && "min-h-40")}
      >
        {value.trim() ? (
          <div className="markdown-preview">
            <Markdown remarkPlugins={REMARK_PLUGINS} components={COMPONENTS}>
              {value}
            </Markdown>
          </div>
        ) : (
          <p className="text-muted-foreground">Nothing to preview.</p>
        )}
      </TabsContent>
    </Tabs>
  );
}

function MarkdownLink({ node, href, ...props }: React.ComponentProps<"a"> & ExtraProps) {
  // react-markdown's syntax tree node, taken out so it doesn't end up as an HTML attribute
  void node;

  // Footnote links: following the hash would count as navigation and close the item drawer
  if (href?.startsWith("#")) {
    return (
      <a
        {...props}
        href={href}
        onClick={(event) => {
          event.preventDefault();
          document.getElementById(decodeURIComponent(href.slice(1)))?.scrollIntoView();
        }}
      />
    );
  }

  return <a {...props} href={href} target="_blank" rel="noopener noreferrer" />;
}
