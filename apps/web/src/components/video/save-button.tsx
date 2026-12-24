'use client';

import { Bookmark } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useRequireViewer } from '@/lib/use-require-viewer';
import { SaveDialog } from './save-dialog';

export function SaveButton({ videoId }: { videoId: string }) {
  const requireViewer = useRequireViewer();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className="max-sm:px-3" onClick={() => requireViewer(() => setOpen(true))}>
        <Bookmark className="size-5" strokeWidth={1.7} aria-hidden="true" /> Enregistrer
      </Button>
      <SaveDialog videoId={videoId} open={open} onOpenChange={setOpen} />
    </>
  );
}
