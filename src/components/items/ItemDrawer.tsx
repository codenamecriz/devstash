"use client";

import { useState } from "react";
import { Tag } from "lucide-react";

import {
  getItemFileUrl,
  getItemTypeLabel,
  LANGUAGE_ITEM_TYPES,
} from "@/lib/constants/item-types";
import type { ItemSummary } from "@/lib/db/items";
import type { ItemDetailJson } from "@/types/items";
import { useItemDetail } from "@/hooks/useItemDetail";
import { CodeEditor } from "@/components/items/CodeEditor";
import { ImagePreview } from "@/components/items/ImagePreview";
import { ItemDrawerActions } from "@/components/items/ItemDrawerActions";
import { ItemDrawerEditForm } from "@/components/items/ItemDrawerEditForm";
import { DrawerSection, ReadOnlySections } from "@/components/items/ItemDrawerSections";
import { ItemTags, ItemTypeIcon } from "@/components/items/ItemParts";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { Badge } from "@/components/ui/badge";
import { SheetTitle } from "@/components/ui/sheet";

interface ItemDrawerProps {
  item: ItemSummary;
  onDeleted: () => void;
}

// The card's data shows right away; the rest fills in once the detail has loaded
export function ItemDrawer({ item, onDeleted }: ItemDrawerProps) {
  const { detail, error, setDetail } = useItemDetail(item.id);
  const [isEditing, setIsEditing] = useState(false);
  const { title, description, type, isFavorite, isPinned } = detail ?? item;

  function handleSaved(saved: ItemDetailJson) {
    setDetail(saved);
    setIsEditing(false);
  }

  return (
    <>
      <header className="flex items-start gap-3 p-4 pr-12 sm:px-6 sm:pr-14">
        <ItemTypeIcon type={type} />
        <div className="min-w-0">
          <SheetTitle className="wrap-break-word">{title}</SheetTitle>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge variant="secondary">{getItemTypeLabel(type.name)}</Badge>
            {detail?.language && <Badge variant="outline">{detail.language}</Badge>}
          </div>
        </div>
      </header>

      {detail && isEditing ? (
        <ItemDrawerEditForm
          detail={detail}
          onCancel={() => setIsEditing(false)}
          onSaved={handleSaved}
        />
      ) : (
        <>
          <ItemDrawerActions
            itemId={item.id}
            typeName={type.name}
            title={title}
            isFavorite={isFavorite}
            isPinned={isPinned}
            copyText={detail && (detail.content ?? detail.url)}
            onEdit={detail && (() => setIsEditing(true))}
            onDeleted={onDeleted}
          />

          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
            {description && (
              <DrawerSection title="Description">
                <p className="whitespace-pre-wrap wrap-break-word">{description}</p>
              </DrawerSection>
            )}
            {detail && <DetailSections detail={detail} />}
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            {!detail && !error && <DetailSkeleton />}
          </div>
        </>
      )}
    </>
  );
}

function DetailSections({ detail }: { detail: ItemDetailJson }) {
  const { id, title, type, content, language, url, tags } = detail;

  return (
    <>
      {type.name === "image" && detail.fileName && (
        <DrawerSection title="Preview">
          <ImagePreview source={getItemFileUrl(id)} alt={title} />
        </DrawerSection>
      )}
      {content && (
        <DrawerSection title="Content">
          {LANGUAGE_ITEM_TYPES.includes(type.name) ? (
            <CodeEditor value={content} language={language} />
          ) : (
            <MarkdownEditor value={content} />
          )}
        </DrawerSection>
      )}
      {url && (
        <DrawerSection title="URL">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-link underline-offset-4 hover:underline"
          >
            {url}
          </a>
        </DrawerSection>
      )}
      {tags.length > 0 && (
        <DrawerSection title="Tags" icon={<Tag className="size-3.5" />}>
          <ItemTags tags={tags} />
        </DrawerSection>
      )}
      <ReadOnlySections detail={detail} />
    </>
  );
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading item" className="animate-pulse space-y-6">
      <div className="space-y-2">
        <div className="h-4 w-16 rounded-md bg-muted" />
        <div className="h-48 rounded-lg bg-muted" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-24 rounded-md bg-muted" />
        <div className="h-5 w-32 rounded-md bg-muted" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-16 rounded-md bg-muted" />
        <div className="h-12 rounded-md bg-muted" />
      </div>
    </div>
  );
}
