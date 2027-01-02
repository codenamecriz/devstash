import { useEffect, useState } from "react";

function hasFiles(dataTransfer: DataTransfer | null) {
  return dataTransfer?.types.includes("Files") ?? false;
}

// A file dropped outside the upload area would otherwise open in the browser and lose the form.
// The area itself has already called preventDefault by the time the event gets here.
function useIgnoreStrayFileDrops() {
  useEffect(() => {
    function ignore(event: DragEvent) {
      if (event.defaultPrevented || !hasFiles(event.dataTransfer)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "none";
    }
    window.addEventListener("dragover", ignore);
    window.addEventListener("drop", ignore);
    return () => {
      window.removeEventListener("dragover", ignore);
      window.removeEventListener("drop", ignore);
    };
  }, []);
}

interface UseFileDropOptions {
  onDrop: (file: File) => void;
  disabled?: boolean;
}

// Drag-and-drop for one file: spread dropProps on the element that accepts it
export function useFileDrop({ onDrop, disabled }: UseFileDropOptions) {
  const [isDragging, setIsDragging] = useState(false);
  useIgnoreStrayFileDrops();

  function handleDragOver(event: React.DragEvent) {
    if (disabled || !hasFiles(event.dataTransfer)) return;
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: React.DragEvent) {
    // Also fires when moving onto a child element
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
  }

  function handleDrop(event: React.DragEvent) {
    setIsDragging(false);
    if (disabled || !hasFiles(event.dataTransfer)) return;
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) onDrop(file);
  }

  return {
    isDragging,
    dropProps: { onDragOver: handleDragOver, onDragLeave: handleDragLeave, onDrop: handleDrop },
  };
}
