import { Calendar, FolderOpen } from "lucide-react";

import type { ItemDetailJson } from "@/types/items";
import { FileInfo } from "@/components/items/FileUpload";
import { Badge } from "@/components/ui/badge";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

// Shown in both view and edit mode; none of these can be edited in the drawer
export function ReadOnlySections({ detail }: { detail: ItemDetailJson }) {
  const { fileName, fileSize, collections, createdAt, updatedAt } = detail;

  return (
    <>
      {fileName && (
        <DrawerSection title="File">
          <FileInfo name={fileName} size={fileSize} />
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

interface DrawerSectionProps {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export function DrawerSection({ title, icon, children }: DrawerSectionProps) {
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
