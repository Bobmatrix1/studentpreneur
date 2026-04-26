import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { db } from '../../utils/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import VerifiedBadge from './VerifiedBadge';

interface UserMentionSelectorProps {
  searchQuery: string | null;
  onSelect: (user: any) => void;
  containerClassName?: string;
}

export default function UserMentionSelector({ searchQuery, onSelect, containerClassName }: UserMentionSelectorProps) {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (searchQuery === null) {
        setUsers([]);
        return;
    }

    const fetchUsers = async () => {
      setLoading(true);
      try {
        const lowerSearch = searchQuery.toLowerCase();
        
        if (searchQuery === "") {
            // Initial suggestions
            const q = query(collection(db, "users"), limit(8));
            const snap = await getDocs(q);
            setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        } else {
            // Parallel search for better results
            const queries = [
                query(collection(db, "users"), where("nickname_lowercase", ">=", lowerSearch), where("nickname_lowercase", "<=", lowerSearch + '\uf8ff'), limit(5)),
                query(collection(db, "users"), where("name_lowercase", ">=", lowerSearch), where("name_lowercase", "<=", lowerSearch + '\uf8ff'), limit(5))
            ];

            const snapshots = await Promise.all(queries.map(q => getDocs(q)));
            const allResults = snapshots.flatMap(snap => snap.docs.map(d => ({ id: d.id, ...d.data() })));
            
            // Deduplicate by ID
            const uniqueResults = Array.from(new Map(allResults.map(u => [u.id, u])).values());
            
            // If still no results, try matching against non-lowercase fields (fallback)
            if (uniqueResults.length === 0) {
                const fallbackQueries = [
                    query(collection(db, "users"), where("nickname", ">=", searchQuery), where("nickname", "<=", searchQuery + '\uf8ff'), limit(5)),
                    query(collection(db, "users"), where("name", ">=", searchQuery), where("name", "<=", searchQuery + '\uf8ff'), limit(5))
                ];
                const fbSnaps = await Promise.all(fallbackQueries.map(q => getDocs(q)));
                const fbResults = fbSnaps.flatMap(snap => snap.docs.map(d => ({ id: d.id, ...d.data() })));
                const uniqueFb = Array.from(new Map(fbResults.map(u => [u.id, u])).values());
                setUsers(uniqueFb);
            } else {
                setUsers(uniqueResults);
            }
        }
      } catch (error) {
        console.error("Error fetching mention users:", error);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchUsers, searchQuery === "" ? 0 : 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  if (searchQuery === null) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      className={`absolute bottom-full left-0 right-0 mb-2 bg-zinc-900/95 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-2xl z-[100] ${containerClassName}`}
    >
      <div className="p-2 border-b border-white/5 bg-white/5">
        <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500 px-2">
            {loading ? "Searching..." : searchQuery === "" ? "Suggestions" : "Found Users"}
        </p>
      </div>
      <div className="max-h-48 overflow-y-auto no-scrollbar">
        {users.length === 0 && !loading ? (
          <div className="p-4 text-center">
             <p className="text-[10px] font-bold text-zinc-600 uppercase">No users found</p>
          </div>
        ) : (
          users.map((user: any) => (
            <button
              key={user.id}
              onClick={() => onSelect(user)}
              className="w-full flex items-center gap-3 p-3 hover:bg-white/10 transition-colors text-left group"
            >
              <Avatar className="w-8 h-8 border border-white/10">
                <AvatarImage src={user.profileUrl} />
                <AvatarFallback className="bg-zinc-800 text-[10px]">{user.name?.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-sm font-bold text-white truncate">{user.name}</p>
                  <VerifiedBadge user={user} size={12} />
                </div>
                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-tight">@{user.nickname || user.name?.replace(/\s+/g, '').toLowerCase()}</p>
              </div>
            </button>
          ))
        )}
      </div>
    </motion.div>
  );
}
