import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { collection, query, onSnapshot } from 'firebase/firestore';
import { db } from '../../utils/firebase';

interface BroadcastPopupProps {
  currentPage: string;
}

export default function BroadcastPopup({ currentPage }: BroadcastPopupProps) {
  const [broadcast, setBroadcast] = useState<any>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "broadcasts"));
    const unsub = onSnapshot(q, (snap) => {
        const now = new Date();
        const active = snap.docs.map(d => ({ id: d.id, ...d.data() }))
            .filter((b: any) => {
                const createdAt = new Date(b.timestamp);
                const durationMs = (b.duration > 1000) ? b.duration : (b.duration || 24) * 3600000;
                const expiresAt = new Date(createdAt.getTime() + durationMs);
                return now < expiresAt && (b.targetPage === 'all' || b.targetPage === currentPage);
            })
            .sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];

        if (active) {
            // Only show if ID is different from last seen OR strictly enforce showing every session?
            // "Appear automatically... when user opens"
            const lastSeen = sessionStorage.getItem('lastSeenBroadcast'); 
            if (lastSeen !== active.id) {
                setBroadcast(active);
                setIsOpen(true);
            }
        }
    });
    return () => unsub();
  }, [currentPage]);

  const handleClose = () => {
      setIsOpen(false);
      if (broadcast) {
          sessionStorage.setItem('lastSeenBroadcast', broadcast.id);
      }
  };

  if (!broadcast) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
        <DialogContent className="sm:max-w-md bg-gray-900 border-gray-800 text-white">
            <DialogHeader>
                <DialogTitle className="text-xl font-bold text-pink-500">{broadcast.title}</DialogTitle>
                <DialogDescription className="text-gray-400">
                    Broadcast Message
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
                {broadcast.imageURL && (
                    <img src={broadcast.imageURL} alt="Broadcast" className="w-full h-48 object-cover rounded-lg border border-white/10" />
                )}
                <p className="text-base leading-relaxed text-gray-200 whitespace-pre-wrap">{broadcast.content}</p>
                {broadcast.linkURL && (
                    <Button asChild className="w-full bg-gradient-to-r from-pink-600 to-orange-600 hover:from-pink-700 hover:to-orange-700 text-white font-bold">
                        <a href={broadcast.linkURL} target="_blank" rel="noopener noreferrer">
                            More Info
                        </a>
                    </Button>
                )}
            </div>
            <DialogFooter>
                <Button variant="ghost" onClick={handleClose} className="text-gray-400 hover:text-white">Close</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
  );
}
