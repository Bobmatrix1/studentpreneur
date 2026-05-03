import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Gift, Zap, Loader2, X } from 'lucide-react';
import { Button } from './ui/button';
import { GIFTS } from '../../utils/gifts';
import { db } from '../../utils/firebase';
import { doc, runTransaction, serverTimestamp, collection, increment } from 'firebase/firestore';
import { toast } from 'sonner';

interface GiftPanelProps {
    postId: string;
    recipientId: string;
    currentUser: any;
    onClose: () => void;
}

export default function GiftPanel({ postId, recipientId, currentUser, onClose }: GiftPanelProps) {
    const [loading, setLoading] = useState<string | null>(null);

    const handleSendGift = async (gift: any) => {
        if (currentUser.uid === recipientId) {
            toast.error("You cannot gift yourself!");
            return;
        }

        setLoading(gift.id);
        try {
            await runTransaction(db, async (transaction) => {
                const senderRef = doc(db, "users", currentUser.uid);
                const receiverRef = doc(db, "users", recipientId);
                const postRef = doc(db, "posts", postId);

                const senderSnap = await transaction.get(senderRef);
                const receiverSnap = await transaction.get(receiverRef);
                
                if (!senderSnap.exists()) throw "Sender does not exist";
                if (!receiverSnap.exists()) throw "Recipient does not exist";
                
                const senderData = senderSnap.data();
                const receiverData = receiverSnap.data();
                
                if ((senderData.spTokens || 0) < gift.price) {
                    throw "Insufficient SP Tokens";
                }

                const senderNickname = senderData.nickname || senderData.name || 'Anonymous';
                const receiverNickname = receiverData.nickname || receiverData.name || 'Builder';

                // 1. Deduct from sender
                transaction.update(senderRef, { 
                    spTokens: increment(-gift.price),
                    spentTokens: increment(gift.price),
                    giftsSentWeekly: increment(1)
                });

                // 2. Add to receiver
                const creditAmount = Math.floor(gift.price * 1.0);
                transaction.update(receiverRef, { 
                    spTokens: increment(creditAmount),
                    receivedTokens: increment(creditAmount)
                });

                // 3. Update post gift stats
                transaction.update(postRef, {
                    [`receivedGifts.${gift.id}`]: increment(1)
                });

                // 4. Log Transaction for Sender
                const senderTxRef = doc(collection(db, `wallets/${currentUser.uid}/transactions`));
                transaction.set(senderTxRef, {
                    type: 'gift_sent',
                    amount: gift.price,
                    giftId: gift.id,
                    icon: gift.icon,
                    recipientId: recipientId,
                    recipientNickname: receiverNickname,
                    postId: postId,
                    status: 'Completed',
                    timestamp: serverTimestamp()
                });

                // 5. Log Transaction for Receiver
                const receiverTxRef = doc(collection(db, `wallets/${recipientId}/transactions`));
                transaction.set(receiverTxRef, {
                    type: 'gift_received',
                    amount: creditAmount,
                    giftId: gift.id,
                    icon: gift.icon,
                    senderId: currentUser.uid,
                    senderName: senderData.name || 'Anonymous',
                    senderNickname: senderNickname,
                    postId: postId,
                    status: 'Completed',
                    timestamp: serverTimestamp()
                });

                // 6. Create Notification
                const notifRef = doc(collection(db, "notifications"));
                transaction.set(notifRef, {
                    userId: recipientId,
                    type: 'gift_received',
                    title: `Received a ${gift.name}! ${gift.icon}`,
                    message: `@${senderNickname} sent you a gift on your post.`,
                    fromUser: currentUser.uid,
                    postId: postId,
                    timestamp: new Date().toISOString(),
                    read: false
                });
            });

            toast.success(`Sent ${gift.icon} ${gift.name}!`);
            onClose();
        } catch (e: any) {
            console.error("Gifting Error:", e);
            toast.error(typeof e === 'string' ? e : "Failed to send gift");
        } finally {
            setLoading(null);
        }
    };

    return (
        <div className="p-6 bg-zinc-950/90 backdrop-blur-2xl rounded-t-[2.5rem] border-t border-white/10 select-none">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h3 className="text-xl font-black uppercase italic text-white flex items-center gap-2">
                        <Gift className="w-5 h-5 text-pink-500" /> Send a Gift
                    </h3>
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-1">Support this builder with SP Tokens</p>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full text-zinc-500">
                    <X className="w-6 h-6" />
                </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
                {GIFTS.map((gift) => (
                    <button
                        key={gift.id}
                        disabled={!!loading}
                        onClick={() => handleSendGift(gift)}
                        className="p-4 bg-white/5 border border-white/5 rounded-2xl hover:border-pink-500/50 hover:bg-pink-500/5 transition-all group flex flex-col items-center gap-2 active:scale-95 disabled:opacity-50"
                    >
                        {loading === gift.id ? (
                            <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
                        ) : (
                            <span className="text-3xl group-hover:scale-125 transition-transform">{gift.icon}</span>
                        )}
                        <div className="text-center">
                            <p className="text-[10px] font-black uppercase text-white tracking-tighter">{gift.name}</p>
                            <p className="text-[9px] font-bold text-pink-500 flex items-center justify-center gap-0.5">
                                <Zap className="w-2.5 h-2.5 fill-current" />
                                {gift.price}
                            </p>
                        </div>
                    </button>
                ))}
            </div>

            <div className="mt-6 p-4 bg-zinc-900/50 rounded-2xl border border-white/5 flex items-center justify-between">
                <p className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Your Balance</p>
                <div className="flex items-center gap-1.5 font-black text-white italic">
                    <Zap className="w-3 h-3 text-pink-500 fill-current" />
                    {currentUser.spTokens || 0} SP
                </div>
            </div>
        </div>
    );
}
