import { useState } from 'react';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { cn } from './ui/utils';

interface MentionTextProps {
  text: string;
  onUserClick?: (uid: string) => void;
  className?: string;
  mentionClassName?: string;
}

export default function MentionText({ text = "", onUserClick, className, mentionClassName }: MentionTextProps) {
  const parts = (text || "").split(/(@\w+)/g);

  const handleMentionClick = async (mention: string) => {
    const userName = mention.substring(1).toLowerCase();
    try {
      const usersRef = collection(db, "users");
      // Search by nickname (prioritized)
      const qNick = query(usersRef, where("nickname_lowercase", "==", userName), limit(1));
      const snapNick = await getDocs(qNick);
      
      let userDoc = snapNick.docs[0];

      if (!userDoc) {
        // Fallback to searching by name
        const qName = query(usersRef, where("name_lowercase", "==", userName), limit(1));
        const snapName = await getDocs(qName);
        userDoc = snapName.docs[0];
      }

      if (userDoc && onUserClick) {
        onUserClick(userDoc.id);
      }
    } catch (error) {
      console.error("Error finding user:", error);
    }
  };

  return (
    <span className={cn("whitespace-pre-wrap", className)}>
      {parts.map((part, i) => {
        if (part.startsWith('@')) {
          const userName = part.substring(1).toLowerCase();
          const isBot = userName.startsWith('bot_');

          return (
            <span
              key={i}
              onClick={() => !isBot && handleMentionClick(part)}
              className={cn(
                "text-blue-400 font-bold",
                !isBot && "cursor-pointer hover:underline",
                mentionClassName
              )}
            >
              {part}
            </span>
          );
        }
        return part;
      })}
    </span>
  );
}
