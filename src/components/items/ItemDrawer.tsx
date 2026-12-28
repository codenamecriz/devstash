"use client";

import { Calendar, FolderOpen, Tag } from "lucide-react";

import { cn } from "@/lib/utils";
import { getItemTypeLabel } from "@/lib/constants/item-types";
import type { ItemSummary } from "@/lib/db/items";
import type { ItemDetailJson } from "@/types/items";
import { useItemDetail } from "@/hooks/useItemDetail";
import { ItemDrawerActions } from "@/components/items/ItemDrawerActions";
import { ItemTags, ItemTypeIcon } from "@/components/items/ItemParts";
import { Badge } from "@/components/ui/badge";
import { SheetTitle } from "@/components/ui/sheet";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

// The card's data shows right away; the rest fills in once the detail has loaded
export function ItemDrawer({ item }: { item: ItemSummary }) {
  const { detail, error } = useItemDetail(item.id);
  const { title, description, type, isFavorite, isPinned } = detail ?? item;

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

      <ItemDrawerActions
        isFavorite={isFavorite}
        isPinned={isPinned}
        copyText={detail && (detail.content ?? detail.url)}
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
  );
}

function DetailSections({ detail }: { detail: ItemDetailJson }) {
  const { content, language, url, fileName, tags, collections, createdAt, updatedAt } = detail;

  return (
    <>
      {content && (
        <DrawerSection title="Content">
          <pre
            className={cn(
              "overflow-x-auto rounded-lg border bg-muted/40 p-4 font-mono text-[0.8rem] leading-relaxed",
              // Code keeps its lines; prose such as prompts and notes wraps
              !language && "whitespace-pre-wrap wrap-break-word"
            )}
          >
            {content}
          </pre>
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
      {fileName && (
        <DrawerSection title="File">
          <p className="break-all">{fileName}</p>
        </DrawerSection>
      )}
      {tags.length > 0 && (
        <DrawerSection title="Tags" icon={<Tag className="size-3.5" />}>
          <ItemTags tags={tags} />
        </DrawerSection>
      )}
      {collections.length > 0 && (
        <DrawerSection title="Collections" icon={<FolderOpen className="size-3.5" />}>
          <div className="flex flex-wrap gap-1.5">
            {collections.map(({ id, name }) => (
              <Badge key={id} variant="outline">
                {name}
              </Badge>
            ))}
          </div>
        </DrawerSection>
      )}
      <DrawerSection title="Details" icon={<Calendar className="size-3.5" />}>
        <dl className="space-y-1.5">
          <DateRow label="Created" date={createdAt} />
          <DateRow label="Updated" date={updatedAt} />
        </dl>
      </DrawerSection>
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

interface DrawerSectionProps {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

function DrawerSection({ title, icon, children }: DrawerSectionProps) {
  return (
    <section>
      <h3 className="mb-2 flex items-center gap-1.5 text-muted-foreground">
        {icon}
        {title}
      </h3>
      {children}
    </section>
  );
}

function DateRow({ label, date }: { label: string; date: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>
        <time dateTime={date}>{DATE_FORMAT.format(new Date(date))}</time>
      </dd>
    </div>
  );
}
