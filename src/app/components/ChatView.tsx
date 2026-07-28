import { useState, useEffect, useLayoutEffect, useRef, useMemo } from 'react';
import { 
  MessageCircle, Send, Paperclip, Mic, Image as ImageIcon, Video as VideoIcon, 
  File as FileIcon, Search, Users, Shield, Plus, Lock, Unlock, Play, Pause, 
  Square, Check, CheckCheck, Activity, Eye, EyeOff, ArrowLeft, MoreVertical, 
  LogOut, PlusCircle, Trash2, X, Info, Settings, Radio, Smile, Keyboard, Camera, RotateCcw, Crop, Download, Reply, Forward, Copy, Pin, ShieldAlert, Ban, ChevronDown, ChevronUp, Pencil, UserPlus, Undo2, Redo2, Palette, Mail, Share2, HelpCircle, User, Lightbulb
} from 'lucide-react';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { toast } from 'sonner';
import { 
  collection, onSnapshot, query, orderBy, where, doc, addDoc, 
  updateDoc, serverTimestamp, getDocs, getDoc, arrayUnion, arrayRemove, increment,
  documentId, setDoc, deleteField, deleteDoc, limitToLast
} from 'firebase/firestore';
import { db, rtdb } from '../../utils/firebase';
import { ref as rtdbRef, onValue } from 'firebase/database';
import VerifiedBadge from './VerifiedBadge';
import { uploadToCloudflare, deleteFromCloudflare } from '../../utils/upload';

interface ChatViewProps {
  user: any;
  onUserClick: (userId: string) => void;
  preSelectedUserId?: string | null;
  onClearSelection?: () => void;
}

export interface ChatTheme {
  id: string;
  name: string;
  bgClass: string;
  headerBgClass: string;
  sentBubbleClass: string;
  receivedBubbleClass: string;
  accentColor: string;
  accentBg: string;
  iconColor: string;
  description: string;
}

export const CHAT_THEMES: ChatTheme[] = [
  {
    id: 'dark_cyber',
    name: 'Dark Cyber (Default)',
    bgClass: 'bg-[#0e1014]',
    headerBgClass: 'bg-[#111317]/80',
    sentBubbleClass: 'bg-gradient-to-r from-pink-600/20 to-purple-600/20 border border-pink-500/20 backdrop-blur-md text-white',
    receivedBubbleClass: 'bg-white/5 backdrop-blur-md border border-white/5 text-zinc-100',
    accentColor: '#ec4899',
    accentBg: 'bg-pink-600',
    iconColor: 'text-pink-400',
    description: 'Original sleek dark theme with glowing pink accents'
  },
  {
    id: 'whatsapp_emerald',
    name: 'WhatsApp Emerald',
    bgClass: 'bg-[#0b141a]',
    headerBgClass: 'bg-[#1f2c34]/90',
    sentBubbleClass: 'bg-[#005c4b]/80 border border-emerald-500/20 backdrop-blur-md text-emerald-50',
    receivedBubbleClass: 'bg-[#202c33]/80 backdrop-blur-md text-zinc-100 border border-white/5',
    accentColor: '#10b981',
    accentBg: 'bg-emerald-600',
    iconColor: 'text-emerald-400',
    description: 'Classic soft WhatsApp dark mode with emerald accents'
  },
  {
    id: 'midnight_neon',
    name: 'Midnight Neon',
    bgClass: 'bg-[#0a0d1a]',
    headerBgClass: 'bg-[#12162d]/90',
    sentBubbleClass: 'bg-indigo-600/20 border border-indigo-500/30 backdrop-blur-md text-indigo-100',
    receivedBubbleClass: 'bg-[#161a2e]/80 backdrop-blur-md text-zinc-100 border border-indigo-500/10',
    accentColor: '#6366f1',
    accentBg: 'bg-indigo-600',
    iconColor: 'text-indigo-400',
    description: 'Soft deep midnight blue with gentle electric neon accents'
  },
  {
    id: 'sunset_glow',
    name: 'Sunset Glow',
    bgClass: 'bg-[#140a12]',
    headerBgClass: 'bg-[#22101e]/90',
    sentBubbleClass: 'bg-gradient-to-r from-rose-600/20 to-amber-600/20 border border-rose-500/30 backdrop-blur-md text-rose-100',
    receivedBubbleClass: 'bg-[#251520]/80 backdrop-blur-md text-zinc-100 border border-rose-500/10',
    accentColor: '#f43f5e',
    accentBg: 'bg-rose-600',
    iconColor: 'text-rose-400',
    description: 'Subtle warm aubergine atmosphere with soft sunset hues'
  },
  {
    id: 'ocean_breeze',
    name: 'Ocean Breeze',
    bgClass: 'bg-[#08121a]',
    headerBgClass: 'bg-[#101f2c]/90',
    sentBubbleClass: 'bg-cyan-600/20 border border-cyan-500/30 backdrop-blur-md text-cyan-100',
    receivedBubbleClass: 'bg-[#132230]/80 backdrop-blur-md text-zinc-100 border border-cyan-500/10',
    accentColor: '#06b6d4',
    accentBg: 'bg-cyan-600',
    iconColor: 'text-cyan-400',
    description: 'Soft deep ocean navy with soothing cyan highlights'
  },
  {
    id: 'amethyst_purple',
    name: 'Amethyst Purple',
    bgClass: 'bg-[#0f091a]',
    headerBgClass: 'bg-[#1a112d]/90',
    sentBubbleClass: 'bg-purple-600/20 border border-purple-500/30 backdrop-blur-md text-purple-100',
    receivedBubbleClass: 'bg-[#1e1530]/80 backdrop-blur-md text-zinc-100 border border-purple-500/10',
    accentColor: '#a855f7',
    accentBg: 'bg-purple-600',
    iconColor: 'text-purple-400',
    description: 'Mystical soft violet with gentle amethyst accents'
  },
  {
    id: 'oled_black',
    name: 'Pure OLED Black',
    bgClass: 'bg-[#000000]',
    headerBgClass: 'bg-[#121212]',
    sentBubbleClass: 'bg-zinc-800/60 text-zinc-100 border border-zinc-700/50 backdrop-blur-md',
    receivedBubbleClass: 'bg-zinc-900/80 text-zinc-200 border border-zinc-800/80 backdrop-blur-md',
    accentColor: '#e4e4e7',
    accentBg: 'bg-zinc-700',
    iconColor: 'text-zinc-300',
    description: 'Ultra dark true black theme with soft matte bubbles'
  }
];

const formatWhatsAppDateHeader = (timestamp: string) => {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  if (isNaN(date.getTime())) return '';

  const now = new Date();
  const dDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const diffTime = dNow.getTime() - dDate.getTime();
  const diffDays = Math.round(diffTime / (1000 * 3600 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays > 1 && diffDays < 7) {
    return date.toLocaleDateString([], { weekday: 'long' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
};

const formatFileSize = (bytes: number, decimals = 2) => {
  if (!bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

const formatBytes = formatFileSize;

const getPhotoCssFilter = (filter: PhotoFilterType | string): string => {
  switch (filter) {
    case 'vintage': return 'sepia(60%) contrast(120%)';
    case 'noir': return 'grayscale(100%) contrast(200%) brightness(80%)';
    case 'vivid': return 'saturate(220%) contrast(110%)';
    case 'warm': return 'sepia(40%) saturate(150%) hue-rotate(-20deg)';
    case 'cool': return 'hue-rotate(190deg) saturate(120%) contrast(105%)';
    case 'dramatic': return 'contrast(180%) saturate(130%) brightness(90%)';
    case 'grayscale': return 'grayscale(100%)';
    case 'sepia': return 'sepia(100%)';
    case 'emerald': return 'hue-rotate(90deg) saturate(140%)';
    case 'cyberpunk': return 'hue-rotate(280deg) saturate(250%) contrast(130%)';
    case 'neon': return 'hue-rotate(180deg) saturate(300%) brightness(110%)';
    case 'sunset': return 'sepia(70%) hue-rotate(-30deg) saturate(200%)';
    case 'golden': return 'sepia(50%) saturate(180%) brightness(105%)';
    default: return 'none';
  }
};

const formatRelativeTime = (timestamp?: number | string): string => {
  if (!timestamp) return '';
  const ts = typeof timestamp === 'string' ? new Date(timestamp).getTime() : timestamp;
  if (!ts || isNaN(ts)) return '';

  const now = Date.now();
  const diffSec = Math.floor((now - ts) / 1000);

  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min${diffMin > 1 ? 's' : ''} ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr${diffHr > 1 ? 's' : ''} ago`;
  
  const d = new Date(ts);
  return `Yesterday at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
};

const isSingleEmoji = (text: string): boolean => {
  if (!text) return false;
  const trimmed = text.trim();
  // Pictographs, variation selectors, skin tone modifiers, zero width joiner sequences
  const emojiRegex = /^(\p{Extended_Pictographic}|\p{Emoji_Presentation})(\uFE0F|\u{1F3FB}-\u{1F3FF})?(\u200D(\p{Extended_Pictographic}|\p{Emoji_Presentation})(\uFE0F|\u{1F3FB}-\u{1F3FF})?)*$/u;
  return emojiRegex.test(trimmed) && !/\s/.test(trimmed);
};

const isHeartEmoji = (text: string): boolean => {
  if (!text) return false;
  const hearts = ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘'];
  return hearts.includes(text.trim());
};

// WhatsApp Iconic View Once SVG Icon (Dashed ring with number 1 in center when unopened)
const ViewOnceIcon = ({ className = "w-5 h-5", active = true }: { className?: string; active?: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className}>
    {/* WhatsApp Circular Dashed Ring */}
    <circle 
      cx="12" cy="12" r="9" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeDasharray="4 2" 
      className={active ? "opacity-100" : "opacity-60"}
    />
    {/* Render '1' inside circle ONLY when unopened / active */}
    {active && (
      <text 
        x="12" y="15.5" 
        textAnchor="middle" 
        fill="currentColor" 
        fontSize="11" 
        fontWeight="900" 
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        1
      </text>
    )}
  </svg>
);

interface EmojiItem {
  char: string;
  tags: string;
  category: string;
}

// Persistent in-memory & LocalStorage caches for 0ms instant WhatsApp UX on slow networks/devices
const userProfileCache: Record<string, any> = {};
let globalChatsCache: any[] | null = null;
const globalMessagesCache: Record<string, any[]> = {};

const STORAGE_CHATS_KEY = 'sp_cached_chats_v2';
const STORAGE_MSGS_PREFIX = 'sp_cached_msgs_v2_';

const getStoredCache = (key: string) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

const setStoredCache = (key: string, value: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    // Ignore quota errors
  }
};

const EMOJI_CATEGORIES = ['Smileys', 'Gestures', 'Hearts & Symbols', 'Animals & Nature', 'Food & Drink', 'Activities & Travel'];

const EMOJI_DB: EmojiItem[] = [
  // --- Smileys ---
  { char: '😀', tags: 'happy smiley face grin smile laugh', category: 'Smileys' },
  { char: '😃', tags: 'happy smiley face grin smile laugh', category: 'Smileys' },
  { char: '😄', tags: 'happy smiley face grin smile laugh', category: 'Smileys' },
  { char: '😁', tags: 'happy smiley face grin smile laugh beam', category: 'Smileys' },
  { char: '😆', tags: 'happy smiley face grin smile laugh squint', category: 'Smileys' },
  { char: '😅', tags: 'happy smiley face grin smile laugh sweat cold sweat', category: 'Smileys' },
  { char: '😂', tags: 'happy smiley face laugh cry tears joy haha funny lol', category: 'Smileys' },
  { char: '🤣', tags: 'happy smiley face laugh rolling floor joy haha funny rofl lol', category: 'Smileys' },
  { char: '😊', tags: 'happy smiley face smile blush eyes satisfied', category: 'Smileys' },
  { char: '😇', tags: 'happy smiley face smile halo angel innocent', category: 'Smileys' },
  { char: '🙂', tags: 'smiley face smile slightly standard', category: 'Smileys' },
  { char: '🙃', tags: 'smiley face smile upside down silly', category: 'Smileys' },
  { char: '😉', tags: 'smiley face smile wink winking eye', category: 'Smileys' },
  { char: '😌', tags: 'smiley face relieved content satisfied calm', category: 'Smileys' },
  { char: '😍', tags: 'smiley face love heart eyes obsessed enamored', category: 'Smileys' },
  { char: '🥰', tags: 'smiley face love heart face warm feelings blushing', category: 'Smileys' },
  { char: '😘', tags: 'smiley face love blow kiss heart face', category: 'Smileys' },
  { char: '😗', tags: 'smiley face kiss kissing face whistle', category: 'Smileys' },
  { char: '😙', tags: 'smiley face kiss kissing face whistle smiling eyes', category: 'Smileys' },
  { char: '😚', tags: 'smiley face kiss kissing face closed eyes blush', category: 'Smileys' },
  { char: '😋', tags: 'smiley face tongue delicious yum yummy tasty food hungry lick', category: 'Smileys' },
  { char: '😛', tags: 'smiley face tongue poking out silly prank', category: 'Smileys' },
  { char: '😝', tags: 'smiley face tongue poking out squint eyes silly prank', category: 'Smileys' },
  { char: '😜', tags: 'smiley face tongue poking out wink eye silly prank', category: 'Smileys' },
  { char: '🤪', tags: 'smiley face tongue crazy zany wild silly', category: 'Smileys' },
  { char: '🤨', tags: 'smiley face eyebrow raised questioning skeptical', category: 'Smileys' },
  { char: '🧐', tags: 'smiley face monocle researcher inspect classy detective', category: 'Smileys' },
  { char: '🤓', tags: 'smiley face nerd geek smart glass book genius', category: 'Smileys' },
  { char: '😎', tags: 'smiley face sunglasses cool chill awesome sleek smart', category: 'Smileys' },
  { char: '🥸', tags: 'smiley face disguise mustache glasses spy secret mask', category: 'Smileys' },
  { char: '🤩', tags: 'smiley face star eyes starry amazed wow excited', category: 'Smileys' },
  { char: '🥳', tags: 'smiley face party celebrate hat horn blower birthday', category: 'Smileys' },
  { char: '😏', tags: 'smiley face smirk sly smug conceited', category: 'Smileys' },
  { char: '😒', tags: 'smiley face unamused glare annoyed bored unhappy', category: 'Smileys' },
  { char: '😞', tags: 'smiley face disappointed sad regret sorry unhappy', category: 'Smileys' },
  { char: '😔', tags: 'smiley face pensive thoughtful sad sorrow unhappy', category: 'Smileys' },
  { char: '😟', tags: 'smiley face worried concerned anxious unhappy nervous', category: 'Smileys' },
  { char: '😕', tags: 'smiley face confused puzzled unsure questioning', category: 'Smileys' },
  { char: '🙁', tags: 'smiley face sad frown slightly unhappy', category: 'Smileys' },
  { char: '☹️', tags: 'smiley face sad frown unhappy', category: 'Smileys' },
  { char: '😣', tags: 'smiley face persevere struggle pain tight eyes', category: 'Smileys' },
  { char: '😖', tags: 'smiley face confounded confused pain angry tight eyes', category: 'Smileys' },
  { char: '😫', tags: 'smiley face tired weary sigh yawn exhausted sleepy', category: 'Smileys' },
  { char: '😩', tags: 'smiley face weary distraught distressed sad unhappy crying', category: 'Smileys' },
  { char: '🥺', tags: 'smiley face pleading puppy begging eyes please sad cute', category: 'Smileys' },
  { char: '😢', tags: 'smiley face sad cry tear crying teardrop unhappy hurt', category: 'Smileys' },
  { char: '😭', tags: 'smiley face sad cry tears crying sob sobbing unhappy loud', category: 'Smileys' },
  { char: '😤', tags: 'smiley face steam nose huff pride triumph win angry', category: 'Smileys' },
  { char: '😠', tags: 'smiley face angry mad annoyed displeased cross', category: 'Smileys' },
  { char: '😡', tags: 'smiley face angry mad red furious rage pouting', category: 'Smileys' },
  { char: '🤬', tags: 'smiley face cursing swearing angry symbols mouth mad rage', category: 'Smileys' },
  { char: '🤯', tags: 'smiley face head exploding mind blown mindblown wow shock', category: 'Smileys' },
  { char: '😳', tags: 'smiley face flushed blush embarrassed shocked wide eyes red cheek', category: 'Smileys' },
  { char: '🥵', tags: 'smiley face hot heat sweat red panting sun warm fever', category: 'Smileys' },
  { char: '🥶', tags: 'smiley face cold ice blue shivering frozen winter snow teeth', category: 'Smileys' },
  { char: '😱', tags: 'smiley face scream fear shocked horror gasp wow movie', category: 'Smileys' },
  { char: '😨', tags: 'smiley face fearful scared shocked afraid nervous', category: 'Smileys' },
  { char: '😰', tags: 'smiley face anxious blue sweat cold sweat fear scared shocked', category: 'Smileys' },
  { char: '😥', tags: 'smiley face sad disappointed relieved sweat teardrop cry', category: 'Smileys' },
  { char: '😓', tags: 'smiley face sweat drip down cold sweat head low worry', category: 'Smileys' },
  { char: '😴', tags: 'smiley face sleep sleeping zzz snoring bed tired', category: 'Smileys' },
  { char: '😷', tags: 'smiley face mask medical doctor sick hospital surgery', category: 'Smileys' },
  { char: '🤒', tags: 'smiley face thermometer sick ill fever temperature head wrap', category: 'Smileys' },
  { char: '🤕', tags: 'smiley face bandage head wrap hurt injury doctor hospital', category: 'Smileys' },
  { char: '🤢', tags: 'smiley face nauseous green sick throwup vomit disgust gross', category: 'Smileys' },
  { char: '🤮', tags: 'smiley face vomit green sick throwup barf gross puke', category: 'Smileys' },
  { char: '🤧', tags: 'smiley face sneeze sick allergy tissue blow nose cold flu', category: 'Smileys' },
  { char: '🥴', tags: 'smiley face woozy dizzy drunk high confused uneven eyes', category: 'Smileys' },
  { char: '😵', tags: 'smiley face dizzy cross eyes shocked dead knock out', category: 'Smileys' },
  { char: '🥱', tags: 'smiley face yawn sleepy tired boring exhaust', category: 'Smileys' },
  { char: '🤠', tags: 'smiley face cowboy hat boots wild west ranch sheriff', category: 'Smileys' },
  { char: '👻', tags: 'ghost spook halloween monster scary white shadow', category: 'Smileys' },
  { char: '👽', tags: 'alien ufo space science fiction outer monster extraterrestrial', category: 'Smileys' },
  { char: '🤖', tags: 'robot bot machine technology cyber sci-fi metal mechanical', category: 'Smileys' },
  { char: '💩', tags: 'poop pile brown smiling turd drop dung toilet gross crap', category: 'Smileys' },
  { char: '🤡', tags: 'clown face party silly makeup nose funny circus', category: 'Smileys' },

  // --- Gestures ---
  { char: '👍', tags: 'thumbs up like good yes positive agree ok hand super', category: 'Gestures' },
  { char: '👎', tags: 'thumbs down dislike bad no negative disagree hand fail', category: 'Gestures' },
  { char: '👌', tags: 'ok hand fine perfect good zero symbol gesture select', category: 'Gestures' },
  { char: '✌️', tags: 'peace sign victory scissor hand gesture finger', category: 'Gestures' },
  { char: '🤞', tags: 'fingers crossed luck wish hope hand gesture', category: 'Gestures' },
  { char: '🤟', tags: 'love you gesture rock on hand fingers', category: 'Gestures' },
  { char: '🤘', tags: 'rock on metal sign hand horns devil fingers rockstar', category: 'Gestures' },
  { char: '🤙', tags: 'call me gesture phone hand fingers sign', category: 'Gestures' },
  { char: '✊', tags: 'raised fist power strength protest solid hand punch', category: 'Gestures' },
  { char: '👊', tags: 'oncoming fist punch hit strike hand gesture solid brawl', category: 'Gestures' },
  { char: '🤛', tags: 'left facing fist punch hand gesture solid', category: 'Gestures' },
  { char: '🤜', tags: 'right facing fist punch hand gesture solid', category: 'Gestures' },
  { char: '👏', tags: 'clapping hands clap bravo congrats well done performance praise', category: 'Gestures' },
  { char: '🙌', tags: 'raising hands celebration praise success wow double hand', category: 'Gestures' },
  { char: '👐', tags: 'open hands spread welcome hug double hand gesture', category: 'Gestures' },
  { char: '🤲', tags: 'palms up together pray request beg book double hand gesture', category: 'Gestures' },
  { char: '🤝', tags: 'handshake deal agreement greeting partnership meet business', category: 'Gestures' },
  { char: '🙏', tags: 'folded hands pray prayer thank you thanks please greet respect namaste', category: 'Gestures' },
  { char: '💪', tags: 'flexed biceps muscle strength power gym workout fit bodybuilder', category: 'Gestures' },
  { char: '🧠', tags: 'brain mind think logic intellect smart intelligence organ', category: 'Gestures' },
  { char: '👀', tags: 'eyes looking watching see eyeball spy stare peek', category: 'Gestures' },
  { char: '✍️', tags: 'writing hand pen pencil write note book edit study homework', category: 'Gestures' },
  { char: '💅', tags: 'nail polish cosmetics makeup beauty hands fingers manicure manicured', category: 'Gestures' },
  { char: '👋', tags: 'waving hand wave hello hi goodbye bye greeting gesture', category: 'Gestures' },

  // --- Hearts & Symbols ---
  { char: '❤️', tags: 'red heart love passion romance classic', category: 'Hearts & Symbols' },
  { char: '🧡', tags: 'orange heart love passion standard', category: 'Hearts & Symbols' },
  { char: '💛', tags: 'yellow heart love friendship happy', category: 'Hearts & Symbols' },
  { char: '💚', tags: 'green heart love jealous envied nature organic', category: 'Hearts & Symbols' },
  { char: '💙', tags: 'blue heart love trust peace loyalty cool', category: 'Hearts & Symbols' },
  { char: '💜', tags: 'purple heart love royalty luxury respect care BTS', category: 'Hearts & Symbols' },
  { char: '🖤', tags: 'black heart love emo dark gothic death sorrow grief', category: 'Hearts & Symbols' },
  { char: '🤍', tags: 'white heart love pure clean peace light', category: 'Hearts & Symbols' },
  { char: '🤎', tags: 'brown heart love earth warm chocolate wood solid', category: 'Hearts & Symbols' },
  { char: '💔', tags: 'broken heart love sad heartbreak split divorces pain', category: 'Hearts & Symbols' },
  { char: '❣️', tags: 'heart exclamation mark punctuation symbol red love', category: 'Hearts & Symbols' },
  { char: '💕', tags: 'two hearts love double affection romantic', category: 'Hearts & Symbols' },
  { char: '💞', tags: 'revolving hearts love rotation orbit romance', category: 'Hearts & Symbols' },
  { char: '💓', tags: 'beating heart love pulse heartbeat pink vibration', category: 'Hearts & Symbols' },
  { char: '💗', tags: 'growing heart love pulsing pink expanding affection', category: 'Hearts & Symbols' },
  { char: '💖', tags: 'sparkling heart love shiny glitter pink cute romance', category: 'Hearts & Symbols' },
  { char: '💘', tags: 'heart arrow cupid love romance valentines target', category: 'Hearts & Symbols' },
  { char: '🔥', tags: 'fire hot flame burn cook heat energy warm trends lit', category: 'Hearts & Symbols' },
  { char: '✨', tags: 'sparkles shiny clean new magic stars glitter starry', category: 'Hearts & Symbols' },
  { char: '🌟', tags: 'glowing star shine bright space space glow glitter gold celestial', category: 'Hearts & Symbols' },
  { char: '⭐', tags: 'star gold shine rating review top best favor yellow', category: 'Hearts & Symbols' },
  { char: '💯', tags: 'hundred points score mark test absolute perfect A+ grade red lines', category: 'Hearts & Symbols' },
  { char: '❌', tags: 'cross mark red X cancel delete incorrect wrong error no', category: 'Hearts & Symbols' },
  { char: '✔️', tags: 'checkmark check tick correct ok verify complete yes', category: 'Hearts & Symbols' },
  { char: '🔒', tags: 'padlock locked secure safety key privacy secret closed', category: 'Hearts & Symbols' },
  { char: '🔓', tags: 'padlock unlocked open free access security clear key release', category: 'Hearts & Symbols' },

  // --- Animals & Nature ---
  { char: '🐶', tags: 'dog face puppy pet animal canine bark friend loyal', category: 'Animals & Nature' },
  { char: '🐱', tags: 'cat face kitten pet animal feline meow purr cute', category: 'Animals & Nature' },
  { char: '🦁', tags: 'lion face animal wild cat forest king roar predator', category: 'Animals & Nature' },
  { char: '🐼', tags: 'panda face animal bamboo china black white bear cute', category: 'Animals & Nature' },
  { char: '🦊', tags: 'fox face animal wild red cunning smart forest', category: 'Animals & Nature' },
  { char: '🐷', tags: 'pig face farm animal pink snout oink pork bacon', category: 'Animals & Nature' },
  { char: '🐵', tags: 'monkey face animal wild jungle banana chimp climb', category: 'Animals & Nature' },
  { char: '🐔', tags: 'chicken farm bird hen cluck egg rooster coop feather', category: 'Animals & Nature' },
  { char: '🐧', tags: 'penguin bird arctic ice snow swim bird flightless black white', category: 'Animals & Nature' },
  { char: '🦆', tags: 'duck bird pond lake mallard quack swim water', category: 'Animals & Nature' },
  { char: '🍀', tags: 'four leaf clover luck st patricks day green leaf plant herb Irish', category: 'Animals & Nature' },
  { char: '🌸', tags: 'cherry blossom flower pink sakura spring bloom petal floral', category: 'Animals & Nature' },
  { char: '🌹', tags: 'rose red flower bloom love romance valentines floral thorn', category: 'Animals & Nature' },
  { char: '🌻', tags: 'sunflower yellow flower seed sun bloom summer floral', category: 'Animals & Nature' },
  { char: '☀️', tags: 'sun hot bright weather summer day daytime light warm sunburst', category: 'Animals & Nature' },
  { char: '🌙', tags: 'crescent moon night space evening celestial sleep dream crescent crescent_moon', category: 'Animals & Nature' },
  { char: '🌈', tags: 'rainbow colors weather sky rain sun spectrum bridge pride LGBT', category: 'Animals & Nature' },
  { char: '⚡', tags: 'high voltage lightning bolt thunder electricity power spark flash energy', category: 'Animals & Nature' },
  { char: '❄️', tags: 'snowflake snow winter cold ice crystal freeze weather holiday', category: 'Animals & Nature' },
  { char: '🌍', tags: 'globe earth africa europe world map planet international global online', category: 'Animals & Nature' },

  // --- Food & Drink ---
  { char: '🍕', tags: 'pizza slice cheese pepperoni fast food junk italian bake crust', category: 'Food & Drink' },
  { char: '🍔', tags: 'hamburger burger beef cheese fast food junk grill bun patty', category: 'Food & Drink' },
  { char: '🍟', tags: 'french fries chips fast food junk potato salted red box', category: 'Food & Drink' },
  { char: '🌭', tags: 'hot dog fast food junk sausage mustard bun grill', category: 'Food & Drink' },
  { char: '🍿', tags: 'popcorn movie cinema snack theater salty corn bucket pop', category: 'Food & Drink' },
  { char: '🍩', tags: 'donut doughnut sweet dessert bake glaze sprinkles pink ring', category: 'Food & Drink' },
  { char: '🍪', tags: 'cookie chocolate chip biscuit sweet snack bake treat cookie_monster', category: 'Food & Drink' },
  { char: '🎂', tags: 'birthday cake sweet dessert candle celebrate party bake slice', category: 'Food & Drink' },
  { char: '🍺', tags: 'beer mug alcohol bar pub drink glass foam pint beverage lager', category: 'Food & Drink' },
  { char: '🍻', tags: 'clinking beer mugs alcohol bar pub drink cheer toast double glass pint toast', category: 'Food & Drink' },
  { char: '🥂', tags: 'clinking glasses champagne alcohol wine bar drink toast celebrate anniversary', category: 'Food & Drink' },
  { char: '☕', tags: 'hot beverage coffee tea cup mug caffeine morning drink steam', category: 'Food & Drink' },

  // --- Activities & Travel ---
  { char: '⚽', tags: 'soccer ball football sport match game goal kick play', category: 'Activities & Travel' },
  { char: '🏀', tags: 'basketball sport game ball hoop dribble play court orange', category: 'Activities & Travel' },
  { char: '🏈', tags: 'american football sport ball game match field play brown oval', category: 'Activities & Travel' },
  { char: '⚾', tags: 'baseball sport ball game match play white red stitch bat', category: 'Activities & Travel' },
  { char: '🎮', tags: 'video game controller play gamer console joystick gaming steam arcade xbox playstation nintendo', category: 'Activities & Travel' },
  { char: '🕹️', tags: 'joystick video game retro gamer play console arcade classic', category: 'Activities & Travel' },
  { char: '🎈', tags: 'balloon red party birthday celebrate float string decoration air helium', category: 'Activities & Travel' },
  { char: '🎉', tags: 'party popper celebrate congrats birthday holiday pop ribbon confetti', category: 'Activities & Travel' },
  { char: '🎊', tags: 'confetti ball celebrate congrats party birthday holiday yellow sphere glitter', category: 'Activities & Travel' },
  { char: '🎁', tags: 'wrapped gift present celebrate birthday holiday surprise ribbon box bow', category: 'Activities & Travel' },
  { char: '📱', tags: 'mobile phone cell device screen display call smartphone touch tech gadget', category: 'Activities & Travel' },
  { char: '💻', tags: 'laptop computer notebook screen display personal workspace tech keyboard coders developers', category: 'Activities & Travel' },
  { char: '💡', tags: 'light bulb idea bulb light energy electricity smart creative innovation glow tech', category: 'Activities & Travel' },
  { char: '🔑', tags: 'key gold lock metal open secure access door password solution', category: 'Activities & Travel' },
  { char: '🚗', tags: 'red car automobile vehicle drive transport road trip street traffic motor', category: 'Activities & Travel' },
  { char: '🚲', tags: 'bicycle bike ride cycle sports transport wheel pedal green travel', category: 'Activities & Travel' },
  { char: '✈️', tags: 'airplane plane flight travel trip airport sky fly vacation international', category: 'Activities & Travel' },
  { char: '🚀', tags: 'rocket space ship launch takeoff speed fast sky planet outer space flight astronaut tech', category: 'Activities & Travel' },
  { char: '🏠', tags: 'house home building live residence family address roof building real estate', category: 'Activities & Travel' },
  { char: '💵', tags: 'dollar banknote money cash currency wealth finance green bills pay invest rich', category: 'Activities & Travel' }
];

const AudioPlayer = ({ 
  src, 
  played, 
  timestamp, 
  isOwn, 
  readBy, 
  isOnlineHidden,
  isPlaying,
  onPlayStateChange,
  onPlay 
}: { 
  src: string; 
  played?: boolean; 
  timestamp?: string; 
  isOwn?: boolean; 
  readBy?: string[]; 
  isOnlineHidden?: boolean;
  isPlaying: boolean;
  onPlayStateChange: (playing: boolean) => void;
  onPlay?: () => void;
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const isSeekingRef = useRef(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const barCount = 28;
  const [bars, setBars] = useState<number[]>([4, 8, 5, 12, 16, 10, 6, 14, 18, 12, 8, 14, 10, 16, 6, 8, 12, 4, 10, 6, 14, 18, 12, 8, 14, 10, 16, 6]);

  const toggleSpeed = (e: React.MouseEvent) => {
    e.stopPropagation();
    const speeds = [1, 1.5, 2, 2.5, 3];
    const currentIndex = speeds.indexOf(playbackSpeed);
    const nextSpeed = speeds[(currentIndex + 1) % speeds.length];
    setPlaybackSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
  };

  useEffect(() => {
    let active = true;
    const loadRealWaveform = async () => {
      try {
        const fetchUrl = src.startsWith('blob:') 
          ? src 
          : (src.includes('?') ? `${src}&nocache=1` : `${src}?nocache=1`);
        const response = await fetch(fetchUrl);
        const arrayBuffer = await response.arrayBuffer();
        let audioBuffer: AudioBuffer | null = null;
        const OfflineContextClass = window.OfflineAudioContext || (window as any).webkitOfflineAudioContext;
        if (OfflineContextClass) {
          const offlineCtx = new OfflineContextClass(1, 44100, 44100);
          audioBuffer = await offlineCtx.decodeAudioData(arrayBuffer);
        } else {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (!AudioContextClass) return;
          const audioContext = new AudioContextClass();
          try {
            audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
          } finally {
            if (audioContext.state !== 'closed') {
              audioContext.close().catch(() => {});
            }
          }
        }

        if (!audioBuffer) return;
        const rawData = audioBuffer.getChannelData(0);
        
        const blockSize = Math.floor(rawData.length / barCount);
        const peaks = [];
        for (let i = 0; i < barCount; i++) {
          let sum = 0;
          for (let j = 0; j < blockSize; j++) {
            sum += Math.abs(rawData[i * blockSize + j] || 0);
          }
          peaks.push(sum / blockSize);
        }
        
        const maxVal = Math.max(...peaks) || 1;
        // Map peaks to heights between 3px and 16px
        const normalized = peaks.map(p => Math.max(3, Math.round((p / maxVal) * 16)));
        
        if (active) {
          setBars(normalized);
        }
      } catch (e) {
        console.warn("Could not decode real audio waveform, using template:", e);
      }
    };
    loadRealWaveform();
    return () => {
      active = false;
    };
  }, [src]);

  const containerRef = useRef<HTMLDivElement>(null);

  const handlePointerInteraction = (clientX: number, isFinal = false) => {
    if (containerRef.current && duration > 0) {
      const rect = containerRef.current.getBoundingClientRect();
      const clickX = clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, clickX / rect.width));
      const newTime = percentage * duration;
      setCurrentTime(newTime);
      if (isFinal && audioRef.current) {
        audioRef.current.currentTime = newTime;
      }
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || duration === 0) return;
    setIsSeeking(true);
    isSeekingRef.current = true;
    handlePointerInteraction(e.clientX, true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.buttons === 1 && isSeekingRef.current) {
      handlePointerInteraction(e.clientX, false);
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isSeekingRef.current) {
      handlePointerInteraction(e.clientX, true);
      isSeekingRef.current = false;
      setIsSeeking(false);
    }
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isSeekingRef.current) {
      handlePointerInteraction(e.clientX, true);
      isSeekingRef.current = false;
      setIsSeeking(false);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!audioRef.current || duration === 0) return;
    setIsSeeking(true);
    isSeekingRef.current = true;
    if (e.touches[0]) {
      handlePointerInteraction(e.touches[0].clientX, true);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isSeekingRef.current && e.touches[0]) {
      handlePointerInteraction(e.touches[0].clientX, false);
    }
  };

  const handleTouchEnd = () => {
    if (isSeekingRef.current) {
      if (audioRef.current) {
        audioRef.current.currentTime = currentTime;
      }
      isSeekingRef.current = false;
      setIsSeeking(false);
    }
  };

  const togglePlay = () => {
    if (audioRef.current) {
      const nextPlayState = !isPlaying;
      onPlayStateChange(nextPlayState);
      if (nextPlayState && onPlay) {
        onPlay();
      }
    }
  };

  // Sync play/pause requests from parent coordinator
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [isPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      if (!isSeekingRef.current && !audio.seeking) {
        setCurrentTime(audio.currentTime);
      }
    };
    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onEnded = () => {
      onPlayStateChange(false);
      setCurrentTime(0);
    };
    const onSeeked = () => {
      if (!isSeekingRef.current) {
        setCurrentTime(audio.currentTime);
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('seeked', onSeeked);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('seeked', onSeeked);
    };
  }, [onPlayStateChange]);

  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  const formatMessageTime = (ts: string) => {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex items-center gap-2 w-full min-w-[220px] max-w-[290px]">
      <audio ref={audioRef} src={src} preload="auto" />
      <button 
        onClick={togglePlay} 
        className={`w-9 h-9 rounded-full flex items-center justify-center text-white transition-colors shrink-0 shadow-lg ${
          played 
            ? 'bg-white/10 hover:bg-white/20 text-zinc-400 border border-white/5 shadow-black/10' 
            : 'bg-pink-600 hover:bg-pink-700 text-white shadow-pink-600/20'
        }`}
      >
        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
      </button>

      {/* Speed Pill Button (1.0x to 3.0x) */}
      <button
        type="button"
        onClick={toggleSpeed}
        className="px-1.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[9px] font-black text-pink-400 border border-white/10 transition-all shrink-0 active:scale-95"
        title="Speed Control (1.0x - 3.0x)"
      >
        {playbackSpeed.toFixed(1)}x
      </button>
      <div className="flex-1 min-w-0">
        <div 
          ref={containerRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="relative flex items-center h-7 w-full cursor-pointer select-none"
        >
          <div className="flex items-end gap-[2px] w-full h-full pb-1 pointer-events-none">
            {bars.map((h, index) => {
              const percentage = (index / barCount) * 100;
              const isPlayed = duration ? (currentTime / duration) * 100 >= percentage : false;
              return (
                <div 
                  key={index} 
                  className="w-[2.5px] rounded-full transition-colors duration-150 shrink-0"
                  style={{ 
                    height: `${h * 1.1}px`, 
                    backgroundColor: isPlayed 
                      ? (played ? '#a1a1aa' : '#ec4899') 
                      : 'rgba(255, 255, 255, 0.15)' 
                  }} 
                />
              );
            })}
          </div>
        </div>
        <div className="flex justify-between items-center text-[9px] text-zinc-500 mt-0.5 select-none pr-1">
          <span className="font-semibold tabular-nums">
            {isPlaying ? formatTime(currentTime) : formatTime(duration)}
          </span>
          <div className="flex items-center gap-1 opacity-80">
            <span className="text-[8px] text-zinc-500 font-semibold">
              {timestamp ? formatMessageTime(timestamp) : ''}
            </span>
            {isOwn && (() => {
              const isRead = Boolean(readBy && readBy.length > 1);
              return (isRead && !isOnlineHidden) ? (
                <CheckCheck className="w-3 h-3 text-pink-500 shrink-0" title="Read" />
              ) : (
                <CheckCheck className="w-3 h-3 text-zinc-400 shrink-0" title="Delivered" />
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
};

const formatLastSeen = (lastSeenStr: string) => {
  if (!lastSeenStr) return '';
  try {
    const date = new Date(lastSeenStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    if (diffDays === 0) {
      return `today at ${timeString}`;
    } else if (diffDays === 1) {
      return `yesterday at ${timeString}`;
    } else {
      return `${date.toLocaleDateString()} at ${timeString}`;
    }
  } catch (e) {
    return '';
  }
};

export interface WhatsAppStatusItem {
  id: string;
  userId: string;
  userName: string;
  userNickname?: string;
  userAvatar?: string;
  type: 'image' | 'video' | 'audio' | 'text';
  mediaUrl?: string;
  caption?: string;
  text?: string;
  bgColor?: string;
  fontStyle?: string;
  createdAt: number;
  expiresAt: number;
  isViewOnce?: boolean;
  viewers?: string[];
  viewerProfiles?: { uid: string; name: string; avatar?: string; viewedAt: number }[];
}

export interface UserStatusStack {
  userId: string;
  userName: string;
  userNickname?: string;
  userAvatar?: string;
  items: WhatsAppStatusItem[];
  hasUnviewed: boolean;
  latestTime: number;
}

const formatVNTime = (sec: number) => {
  const mins = Math.floor(sec / 60);
  const secs = sec % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const isAudioMessage = (content: string) => {
  if (!content) return false;
  return content.includes('Voice message') || content === 'Sent a audio' || content.includes('🎙️');
};

const StatusAudioWaveformPlayer = ({ 
  audioUrl, 
  onReRecord,
  isActive = true,
  caption,
  onEnded,
  onProgress
}: { 
  audioUrl: string; 
  onReRecord?: () => void;
  isActive?: boolean;
  caption?: string;
  onEnded?: () => void;
  onProgress?: (pct: number) => void;
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onProgressRef = useRef(onProgress);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let animId: number;
    const updateProgress = () => {
      if (audio && audio.duration && isFinite(audio.duration)) {
        setCurrentTime(audio.currentTime);
        if (onProgressRef.current && isActive) {
          onProgressRef.current(Math.min(100, (audio.currentTime / audio.duration) * 100));
        }
      }
      animId = requestAnimationFrame(updateProgress);
    };

    if (isActive) {
      audio.currentTime = 0;
      setCurrentTime(0);
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
      animId = requestAnimationFrame(updateProgress);
    } else {
      audio.pause();
      audio.currentTime = 0;
      setCurrentTime(0);
      setIsPlaying(false);
    }

    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [isActive, audioUrl]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().then(() => setIsPlaying(true)).catch(console.error);
    }
  };

  const handleTimeUpdate = () => {
    if (!isActive) return;
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTime(audio.currentTime);
    if (audio.duration && isFinite(audio.duration) && onProgress) {
      onProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
    }
  };

  const handleLoadedMetadata = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setDuration(audio.duration || 0);
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    if (onEnded) onEnded();
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const newTime = Number(e.target.value);
    audio.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="w-full p-4 bg-gradient-to-br from-pink-950/60 via-purple-950/60 to-zinc-900 border border-pink-500/30 rounded-3xl space-y-3 shadow-2xl backdrop-blur-md">
      <audio
        ref={audioRef}
        src={audioUrl}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleAudioEnded}
      />

      <div className="flex items-center gap-3">
        {/* WhatsApp Circular Gradient Play/Pause Button */}
        <button
          type="button"
          onClick={togglePlay}
          className="w-12 h-12 rounded-full bg-gradient-to-r from-pink-600 to-rose-600 text-white flex items-center justify-center shadow-lg shadow-pink-600/40 hover:scale-105 active:scale-95 transition-all shrink-0 cursor-pointer"
        >
          {isPlaying ? (
            <Pause className="w-5 h-5 fill-white text-white" />
          ) : (
            <Play className="w-5 h-5 fill-white text-white ml-0.5" />
          )}
        </button>

        {/* WhatsApp Voice Note Waveform Bar & Progress */}
        <div className="flex-1 space-y-1 min-w-0">
          <div className="relative flex items-center gap-[2px] h-8 overflow-hidden py-1">
            {/* Waveform Bars */}
            {[...Array(32)].map((_, i) => {
              const barPercent = (i / 31) * 100;
              const isPlayed = progressPercent >= barPercent || (currentTime >= duration && duration > 0);
              const heights = [30, 55, 80, 40, 70, 95, 35, 85, 60, 90, 45, 75, 40, 85, 55, 95, 35, 65, 80, 45, 90, 60, 75, 35, 65, 85, 45, 95, 50, 80, 40, 70];
              const heightPct = heights[i % heights.length];

              return (
                <div
                  key={i}
                  className={`flex-1 rounded-full transition-all duration-75 ${
                    isPlayed 
                      ? 'bg-gradient-to-t from-pink-600 to-rose-400 shadow-sm shadow-pink-500/60' 
                      : 'bg-white/20'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              );
            })}

            {/* Glowing Playhead Handle Indicator */}
            {duration > 0 && (
              <div 
                className="absolute top-1/2 -translate-y-1/2 w-2.5 h-4 rounded-full bg-white shadow-lg shadow-pink-500/80 pointer-events-none transition-all duration-75 z-10 border border-pink-500"
                style={{ left: `calc(${Math.min(98, Math.max(0, progressPercent))}% - 5px)` }}
              />
            )}

            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.01}
              value={currentTime}
              onChange={handleSeek}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-20"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-bold text-zinc-300">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      {caption && (
        <p className="text-xs text-zinc-200 font-medium text-center pt-1 border-t border-white/10">{caption}</p>
      )}

      {onReRecord && (
        <div className="flex items-center justify-between pt-1 border-t border-white/10">
          <span className="text-[11px] font-bold text-pink-400 flex items-center gap-1">
            <Mic className="w-3.5 h-3.5" />
            Voice Note Preview
          </span>
          <button
            type="button"
            onClick={onReRecord}
            className="text-xs font-bold text-red-400 hover:text-red-300 hover:underline flex items-center gap-1 transition-all"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Re-record</span>
          </button>
        </div>
      )}
    </div>
  );
};

const StatusVideoPlayer = ({ 
  src, 
  isActive, 
  caption,
  onEnded,
  onProgress
}: { 
  src?: string; 
  isActive: boolean; 
  caption?: string;
  onEnded?: () => void;
  onProgress?: (pct: number) => void;
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const onProgressRef = useRef(onProgress);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    if (isActive) {
      video.currentTime = 0;
      video.muted = false;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          video.muted = true;
          video.play().catch(console.error);
        });
      }

      // 60fps requestAnimationFrame progress tracking for silky smooth bar motion
      const updateProgress = () => {
        if (video && video.duration && isFinite(video.duration) && onProgressRef.current) {
          onProgressRef.current(Math.min(100, (video.currentTime / video.duration) * 100));
        }
        animFrameRef.current = requestAnimationFrame(updateProgress);
      };
      animFrameRef.current = requestAnimationFrame(updateProgress);

    } else {
      video.pause();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    }

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isActive, src]);

  if (!src) return null;

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-black overflow-hidden">
      <video
        ref={videoRef}
        src={src}
        preload="auto"
        playsInline
        onEnded={onEnded}
        className="w-full h-full object-cover sm:object-contain rounded-none sm:rounded-2xl pointer-events-none"
      />
      {caption && (
        <div className="absolute bottom-6 inset-x-4 p-3 rounded-2xl bg-black/60 backdrop-blur-md text-white text-sm text-center z-20">
          {caption}
        </div>
      )}
    </div>
  );
};

export default function ChatView({ user, onUserClick, preSelectedUserId, onClearSelection }: ChatViewProps) {
  // Current user's profile settings
  const [currentUserProfile, setCurrentUserProfile] = useState<any>(null);
  
  // Persistent Storage Hydration
  const initialStoredChats = getStoredCache(STORAGE_CHATS_KEY);
  const [friends, setFriends] = useState<any[]>([]);
  const [chats, setChats] = useState<any[]>(globalChatsCache || initialStoredChats || []);
  const [selectedChat, setSelectedChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [currentlyPlayingSrc, setCurrentlyPlayingSrc] = useState<string | null>(null);
  
  // UI states
  const [activeTab, setActiveTab] = useState<'all' | 'friends' | 'groups' | 'communities'>('all');
  const [searchText, setSearchText] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [loadingChats, setLoadingChats] = useState<boolean>(!globalChatsCache && !initialStoredChats);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [onlineStatuses, setOnlineStatuses] = useState<Record<string, boolean>>({});
  
  // Modals
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState<'group' | 'community' | null>(null);
  const [createName, setCreateName] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [selectedFriendsForCreate, setSelectedFriendsForCreate] = useState<string[]>([]);
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);
  const [showAddMembersModal, setShowAddMembersModal] = useState(false);

  // Group & Community Management
  const [isEditingGroupInfo, setIsEditingGroupInfo] = useState<boolean>(false);
  const [editGroupName, setEditGroupName] = useState<string>('');
  const [editGroupDesc, setEditGroupDesc] = useState<string>('');
  const groupPicInputRef = useRef<HTMLInputElement>(null);
  const createGroupPicInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingGroupPic, setIsUploadingGroupPic] = useState<boolean>(false);
  const [createGroupAvatar, setCreateGroupAvatar] = useState<string>('');
  const [memberToRemove, setMemberToRemove] = useState<{ id: string; name: string } | null>(null);
  const [adminActionModal, setAdminActionModal] = useState<{ type: 'promote' | 'demote'; memberId: string; memberName: string } | null>(null);
  const [showDeleteGroupPrompt, setShowDeleteGroupPrompt] = useState<boolean>(false);

  // In-Chat Search State
  const [showInChatSearch, setShowInChatSearch] = useState<boolean>(false);
  const [inChatSearchQuery, setInChatSearchQuery] = useState<string>('');
  const [inChatSearchResults, setInChatSearchResults] = useState<any[]>([]);
  const [inChatSearchIndex, setInChatSearchIndex] = useState<number>(0);

  // Header Three-Dot Menu State
  const [showHeaderThreeDotMenu, setShowHeaderThreeDotMenu] = useState<boolean>(false);
  const [showMoreSubmenu, setShowMoreSubmenu] = useState<boolean>(false);
  const [showClearChatPrompt, setShowClearChatPrompt] = useState<boolean>(false);
  const [showExitGroupPrompt, setShowExitGroupPrompt] = useState<boolean>(false);

  // Disappearing Messages State
  const [showDisappearingMessagesModal, setShowDisappearingMessagesModal] = useState<boolean>(false);

  // Media, Links & Docs Gallery State
  const [showMediaGalleryModal, setShowMediaGalleryModal] = useState<boolean>(false);
  const [mediaGalleryTab, setMediaGalleryTab] = useState<'media' | 'docs' | 'links'>('media');

  // Image Editor Modal & Step-by-Step History Stack
  type PhotoFilterType = 'none' | 'grayscale' | 'sepia' | 'vintage' | 'vibrant' | 'emerald' | 'warm' | 'invert' | 'cyberpunk' | 'neon' | 'sunset' | 'drama' | 'cool' | 'golden' | 'noir' | 'pastel';
  type PhotoFontType = 'sans' | 'serif' | 'mono' | 'script' | 'impact' | 'comic' | 'futuristic' | 'gothic' | 'neon' | 'marker';

  // Step-by-Step History Stack with Vector Path Engine
  interface StrokePoint {
    x: number;
    y: number;
  }

  interface DrawingStroke {
    points: StrokePoint[];
    color: string;
    size: number;
  }

  interface EditorSnapshot {
    rotation: number;
    filter: PhotoFilterType;
    text: string;
    textFont: PhotoFontType;
    textColor: string;
    textPos: { x: number; y: number };
    textScale: number;
    strokes: DrawingStroke[];
  }

  const [showImageEditorModal, setShowImageEditorModal] = useState<boolean>(false);
  const [editingImageUrl, setEditingImageUrl] = useState<string | null>(null);
  const [isStatusImageEditing, setIsStatusImageEditing] = useState<boolean>(false);
  const [isApplyingStatusEdits, setIsApplyingStatusEdits] = useState<boolean>(false);
  const [isCameraTargetStatus, setIsCameraTargetStatus] = useState<boolean>(false);
  const [isStatusViewOnce, setIsStatusViewOnce] = useState<boolean>(false);
  const [statusProgress, setStatusProgress] = useState<number>(0);
  const cameraPreviewVideoRef = useRef<HTMLVideoElement | null>(null);
  const [isCameraPreviewPlaying, setIsCameraPreviewPlaying] = useState<boolean>(true);
  const [statusFilesList, setStatusFilesList] = useState<{ file: File; previewUrl: string; type: 'image' | 'video'; caption: string; isViewOnce: boolean; filter: PhotoFilterType; rotation: number }[]>([]);
  const [activeStatusFileIndex, setActiveStatusFileIndex] = useState<number>(0);
  const [showSendToChatModal, setShowSendToChatModal] = useState<boolean>(false);
  const [mediaToSendToChat, setMediaToSendToChat] = useState<{ url: string; type: 'image' | 'video' | 'text'; caption?: string } | null>(null);
  const [sendToChatSelectedIds, setSendToChatSelectedIds] = useState<string[]>([]);
  const [sendToChatSearchQuery, setSendToChatSearchQuery] = useState<string>('');
  const [isSendingToChats, setIsSendingToChats] = useState<boolean>(false);
  const [imageRotation, setImageRotation] = useState<number>(0);
  const [imageFitMode, setImageFitMode] = useState<'contain' | 'cover'>('contain');
  const [imageFilter, setImageFilter] = useState<PhotoFilterType>('none');
  const [editorText, setEditorText] = useState<string>('');
  const [editorFont, setEditorFont] = useState<PhotoFontType>('sans');
  const [editorColor, setEditorColor] = useState<string>('#ffffff');
  const [editorTextPos, setEditorTextPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [editorTextScale, setEditorTextScale] = useState<number>(1);
  const [isDraggingText, setIsDraggingText] = useState<boolean>(false);
  const [showTextInput, setShowTextInput] = useState<boolean>(false);
  // Chat Theme Engine State (Default: dark_cyber)
  const [selectedThemeId, setSelectedThemeId] = useState<string>(() => {
    return localStorage.getItem('sp_chat_theme_id') || 'dark_cyber';
  });
  const [showThemeModal, setShowThemeModal] = useState<boolean>(false);
  const [showOutsideThreeDotMenu, setShowOutsideThreeDotMenu] = useState<boolean>(false);
  const [showReportBugModal, setShowReportBugModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showSuggestionsModal, setShowSuggestionsModal] = useState<boolean>(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState<boolean>(false);
  const [bugReportText, setBugReportText] = useState<string>('');
  const [suggestionText, setSuggestionText] = useState<string>('');

  // WhatsApp 24h Status Feature States
  const [allStatuses, setAllStatuses] = useState<WhatsAppStatusItem[]>(() => {
    try {
      const cached = localStorage.getItem(`sp_statuses_cache_${user?.uid || 'guest'}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        const now = Date.now();
        return parsed.filter((item: WhatsAppStatusItem) => item.expiresAt > now && (now - item.createdAt < 24 * 60 * 60 * 1000));
      }
    } catch (e) {}
    return [];
  });
  const [showCreateStatusModal, setShowCreateStatusModal] = useState<boolean>(false);
  const [statusCreateType, setStatusCreateType] = useState<'text' | 'image' | 'video' | 'audio'>('text');
  const [statusText, setStatusText] = useState<string>('');
  const [statusCaption, setStatusCaption] = useState<string>('');
  const [statusBgColor, setStatusBgColor] = useState<string>('from-pink-600 via-rose-600 to-purple-800');
  const [statusFontStyle, setStatusFontStyle] = useState<string>('font-sans');
  const [activeStatusEditorSection, setActiveStatusEditorSection] = useState<'font' | 'color'>('font');
  const [statusFile, setStatusFile] = useState<File | null>(null);
  const [statusFilePreview, setStatusFilePreview] = useState<string>('');
  const [statusAudioBlob, setStatusAudioBlob] = useState<Blob | null>(null);
  const [statusAudioUrl, setStatusAudioUrl] = useState<string>('');
  const [isRecordingStatusAudio, setIsRecordingStatusAudio] = useState<boolean>(false);
  const [statusAudioTimer, setStatusAudioTimer] = useState<number>(0);
  const [isPostingStatus, setIsPostingStatus] = useState<boolean>(false);
  const statusMediaRecorderRef = useRef<MediaRecorder | null>(null);
  const statusAudioChunksRef = useRef<Blob[]>([]);
  const statusTimerIntervalRef = useRef<any>(null);

  // Status Viewer States
  const [activeViewerStack, setActiveViewerStack] = useState<UserStatusStack | null>(null);
  const [activeStatusIndex, setActiveStatusIndex] = useState<number>(0);
  const [isStatusPaused, setIsStatusPaused] = useState<boolean>(false);
  const [showViewersList, setShowViewersList] = useState<boolean>(false);
  const [statusReplyText, setStatusReplyText] = useState<string>('');

  // WhatsApp Privacy Settings State
  const [privacySettings, setPrivacySettings] = useState<{
    lastSeen: 'everyone' | 'friends' | 'nobody';
    onlineStatus: 'everyone' | 'same_as_last_seen';
    profilePhoto: 'everyone' | 'friends' | 'nobody';
    about: 'everyone' | 'friends' | 'nobody';
    readReceipts: boolean;
  }>(() => {
    const saved = localStorage.getItem('sp_privacy_settings');
    if (saved) {
      try { 
        const parsed = JSON.parse(saved);
        if (parsed.lastSeen === 'contacts') parsed.lastSeen = 'friends';
        if (parsed.profilePhoto === 'contacts') parsed.profilePhoto = 'friends';
        if (parsed.about === 'contacts') parsed.about = 'friends';
        return parsed;
      } catch (e) {}
    }
    return {
      lastSeen: 'everyone',
      onlineStatus: 'everyone',
      profilePhoto: 'everyone',
      about: 'everyone',
      readReceipts: true
    };
  });

  const updatePrivacySetting = (key: string, value: any) => {
    setPrivacySettings(prev => {
      const updated = { ...prev, [key]: value };
      localStorage.setItem('sp_privacy_settings', JSON.stringify(updated));
      return updated;
    });
    toast.success("Privacy setting updated!");
  };

  const getEffectiveSetting = (val: string, lastSeenVal: string) => {
    return val === 'same_as_last_seen' ? lastSeenVal : val;
  };

  const isPhotoVisibleForUser = (targetUser: any) => {
    if (!targetUser || targetUser.uid === user.uid) return true;
    const effective = getEffectiveSetting(privacySettings.profilePhoto, privacySettings.lastSeen);
    if (effective === 'everyone') return true;
    if (effective === 'nobody') return false;
    if (effective === 'friends') {
      return friends.some(f => f.id === targetUser.uid || f.uid === targetUser.uid);
    }
    return true;
  };

  const isAboutVisibleForUser = (targetUser: any) => {
    if (!targetUser || targetUser.uid === user.uid) return true;
    const effective = getEffectiveSetting(privacySettings.about, privacySettings.lastSeen);
    if (effective === 'everyone') return true;
    if (effective === 'nobody') return false;
    if (effective === 'friends') {
      return friends.some(f => f.id === targetUser.uid || f.uid === targetUser.uid);
    }
    return true;
  };

  // Global capture-phase outside click & touch listener for Outside Three-Dot Menu
  useEffect(() => {
    if (!showOutsideThreeDotMenu) return;

    const handleGlobalClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement;
      const container = document.getElementById('outside-three-dot-container');
      if (container && !container.contains(target)) {
        setShowOutsideThreeDotMenu(false);
      }
    };

    window.addEventListener('click', handleGlobalClick, true);
    window.addEventListener('touchstart', handleGlobalClick, true);

    return () => {
      window.removeEventListener('click', handleGlobalClick, true);
      window.removeEventListener('touchstart', handleGlobalClick, true);
    };
  }, [showOutsideThreeDotMenu]);

  // Auto-close menu when switching chats, tabs, or mobile view
  useEffect(() => {
    setShowOutsideThreeDotMenu(false);
  }, [selectedChat?.id, activeTab, mobileView]);

  const activeTheme = CHAT_THEMES.find(t => t.id === selectedThemeId) || CHAT_THEMES[0];

  const changeTheme = (themeId: string) => {
    setSelectedThemeId(themeId);
    localStorage.setItem('sp_chat_theme_id', themeId);
    toast.success(`Theme updated to ${CHAT_THEMES.find(t => t.id === themeId)?.name || 'Theme'}`);
  };

  const [isPenActive, setIsPenActive] = useState<boolean>(false);
  const [penColor, setPenColor] = useState<string>('#ec4899');
  const [penSize, setPenSize] = useState<number>(8);
  const penColorRef = useRef<string>('#ec4899');
  const penSizeRef = useRef<number>(8);
  const drawingStrokesRef = useRef<DrawingStroke[]>([]);
  const currentStrokeRef = useRef<StrokePoint[]>([]);

  useEffect(() => {
    penColorRef.current = penColor;
  }, [penColor]);

  useEffect(() => {
    penSizeRef.current = penSize;
  }, [penSize]);

  const exportEditedPhoto = async (baseImageUrl: string, filter: PhotoFilterType | string, rot: number): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width || 1280;
        canvas.height = img.naturalHeight || img.height || 720;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(baseImageUrl);

        ctx.save();
        if (filter && filter !== 'none') {
          ctx.filter = getPhotoCssFilter(filter);
        }

        if (rot % 360 !== 0) {
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate((rot * Math.PI) / 180);
          ctx.drawImage(img, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
        } else {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }
        ctx.restore();

        if (drawingCanvasRef.current) {
          ctx.drawImage(drawingCanvasRef.current, 0, 0, canvas.width, canvas.height);
        }

        if (editorText.trim()) {
          ctx.save();
          ctx.fillStyle = editorColor || '#ffffff';
          ctx.font = `bold ${Math.round(canvas.height * 0.05 * editorTextScale)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
          ctx.shadowBlur = 8;
          const posX = (editorTextPos.x / 100) * canvas.width;
          const posY = (editorTextPos.y / 100) * canvas.height;
          ctx.fillText(editorText, posX, posY);
          ctx.restore();
        }

        resolve(canvas.toDataURL('image/jpeg', 0.95));
      };
      img.onerror = () => resolve(baseImageUrl);
      img.src = baseImageUrl;
    });
  };

  const resetImageEditorState = () => {
    setImageRotation(0);
    setImageFilter('none');
    setEditorText('');
    setEditorTextPos({ x: 50, y: 50 });
    setEditorTextScale(1);
    setEditorColor('#ffffff');
    setEditorFont('sans');
    setIsPenActive(false);
    setShowTextInput(false);
    drawingStrokesRef.current = [];
    currentStrokeRef.current = [];
    if (drawingCanvasRef.current) {
      const canvas = drawingCanvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setEditorHistory([]);
    setHistoryIndex(-1);
  };

  const closeImageEditor = () => {
    setShowImageEditorModal(false);
    setEditingImageUrl(null);
    setIsStatusImageEditing(false);
    resetImageEditorState();
  };

  const openImageEditor = (url: string, isStatus = false) => {
    resetImageEditorState();
    setEditingImageUrl(url);
    setIsStatusImageEditing(isStatus);
    setShowImageEditorModal(true);
  };

  const [isEditorViewOnce, setIsEditorViewOnce] = useState<boolean>(false);
  const [editorHistory, setEditorHistory] = useState<EditorSnapshot[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const drawingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerPreviewRef = useRef<HTMLDivElement | null>(null);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);

  const redrawCanvas = () => {
    if (!drawingCanvasRef.current) return;
    const canvas = drawingCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawingStrokesRef.current.forEach(stroke => {
      if (!stroke.points || stroke.points.length === 0) return;
      ctx.beginPath();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
    });
  };

  useEffect(() => {
    if (showImageEditorModal && drawingCanvasRef.current) {
      const canvas = drawingCanvasRef.current;
      if (canvas.width !== 1000 || canvas.height !== 1000) {
        canvas.width = 1000;
        canvas.height = 1000;
      }
      redrawCanvas();
    }
  }, [showImageEditorModal]);

  const pushEditorSnapshot = (overrides?: Partial<EditorSnapshot>) => {
    const snapshot: EditorSnapshot = {
      rotation: overrides?.rotation ?? imageRotation,
      filter: overrides?.filter ?? imageFilter,
      text: overrides?.text ?? editorText,
      textFont: overrides?.textFont ?? editorFont,
      textColor: overrides?.textColor ?? editorColor,
      textPos: overrides?.textPos ?? editorTextPos,
      textScale: overrides?.textScale ?? editorTextScale,
      strokes: overrides?.strokes ?? JSON.parse(JSON.stringify(drawingStrokesRef.current)),
    };

    setEditorHistory(prev => [...prev.slice(0, historyIndex + 1), snapshot]);
    setHistoryIndex(prev => prev + 1);
  };

  const applySnapshot = (snapshot: EditorSnapshot) => {
    setImageRotation(snapshot.rotation);
    setImageFilter(snapshot.filter);
    setEditorText(snapshot.text);
    setEditorFont(snapshot.textFont);
    setEditorColor(snapshot.textColor);
    setEditorTextPos(snapshot.textPos);
    setEditorTextScale(snapshot.textScale);

    drawingStrokesRef.current = JSON.parse(JSON.stringify(snapshot.strokes || []));
    redrawCanvas();
  };

  // Block User State
  const [showBlockUserPrompt, setShowBlockUserPrompt] = useState<boolean>(false);
  const [showUnblockUserPrompt, setShowUnblockUserPrompt] = useState<boolean>(false);
  const [blockedUsersList, setBlockedUsersList] = useState<string[]>(user?.blockedUsers || []);

  // Attachments
  const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const attachmentRef = useRef<HTMLDivElement>(null);

  // Emoji Picker
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiSearch, setEmojiSearch] = useState('');
  const [activeEmojiTab, setActiveEmojiTab] = useState<string>('All');
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const emojiScrollContainerRef = useRef<HTMLDivElement>(null);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const messageInputRef = useRef<HTMLInputElement>(null);
  const isManualScrollingRef = useRef(false);

  // Camera Modal & WhatsApp Preview State
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraMode, setCameraMode] = useState<'photo' | 'video'>('photo');
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [capturedMedia, setCapturedMedia] = useState<{ blob: Blob; url: string; type: 'image' | 'video' } | null>(null);
  const [mediaCaption, setMediaCaption] = useState('');
  const [mediaRotation, setMediaRotation] = useState(0); // 0, 90, 180, 270
  const [mediaFitMode, setMediaFitMode] = useState<'contain' | 'cover'>('contain');
  const [videoTrim, setVideoTrim] = useState<{ start: number; end: number }>({ start: 0, end: 100 });
  const [fullscreenMedia, setFullscreenMedia] = useState<{ url: string; type: 'image' | 'video'; caption?: string; message?: any } | null>(null);
  const [replyToMessage, setReplyToMessage] = useState<any | null>(null);
  const [forwardMessage, setForwardMessage] = useState<any | null>(null);
  const [selectedForwardChatIds, setSelectedForwardChatIds] = useState<string[]>([]);
  const [forwardSearchQuery, setForwardSearchQuery] = useState<string>('');
  const [selectedMessages, setSelectedMessages] = useState<any[]>([]);
  const [quickReactionMessageId, setQuickReactionMessageId] = useState<string | null>(null);
  const [showMediaCaptionEmojiPicker, setShowMediaCaptionEmojiPicker] = useState<boolean>(false);
  const [isMediaViewOnce, setIsMediaViewOnce] = useState<boolean>(false);
  const [isVNViewOnce, setIsVNViewOnce] = useState<boolean>(false);
  const isVNViewOnceRef = useRef<boolean>(false);
  const [viewOnceAudioModal, setViewOnceAudioModal] = useState<{ url: string; duration?: number; message?: any } | null>(null);

  const toggleVNViewOnce = () => {
    const next = !isVNViewOnce;
    setIsVNViewOnce(next);
    isVNViewOnceRef.current = next;
  };

  const handleMarkViewOnceOpened = async (msg: any) => {
    if (!msg || !selectedChat) return;

    const msgId = msg.id;
    const mediaUrl = msg.mediaUrl;

    // 1. Delete file from Cloudflare R2 cloud storage to purge storage usage!
    if (mediaUrl) {
      deleteFromCloudflare(mediaUrl);
    }

    // 2. Clear mediaUrl & mark viewed in Firestore subcollection message document
    if (msgId !== 'temp') {
      await updateDoc(doc(db, "chats", selectedChat.id, "messages", msgId), {
        viewedBy: arrayUnion(user.uid),
        mediaUrl: "", // Clear URL to free storage/payload in Firestore
        isViewed: true
      }).catch(console.error);
    }

    // 3. Clear mediaUrl & mark viewed in parent chat document lastMessage
    const currentLastMsg = selectedChat.lastMessage;
    if (currentLastMsg && (currentLastMsg.timestamp === msg.timestamp || currentLastMsg.isViewOnce)) {
      const updatedViewedBy = Array.from(new Set([...(currentLastMsg.viewedBy || []), user.uid]));
      await updateDoc(doc(db, "chats", selectedChat.id), {
        lastMessage: {
          ...currentLastMsg,
          viewedBy: updatedViewedBy,
          isViewed: true,
          mediaUrl: "" // Clear URL from parent chat document as well
        }
      }).catch(console.error);
    }
  };

  // Group & Community Admin Helpers
  const handleGroupPicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedChat) return;
    try {
      setIsUploadingGroupPic(true);
      const url = await uploadToCloudflare(file);
      await updateDoc(doc(db, "chats", selectedChat.id), { avatar: url });
      toast.success("Group picture updated!");
    } catch (err) {
      console.error("Failed to upload group picture:", err);
      toast.error("Failed to upload group picture");
    } finally {
      setIsUploadingGroupPic(false);
    }
  };

  const handleCreateGroupPicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingGroupPic(true);
      const url = await uploadToCloudflare(file);
      setCreateGroupAvatar(url);
      toast.success("Picture added!");
    } catch (err) {
      toast.error("Failed to upload picture");
    } finally {
      setIsUploadingGroupPic(false);
    }
  };

  const handleSaveGroupInfo = async () => {
    if (!selectedChat || !editGroupName.trim()) return;
    try {
      await updateDoc(doc(db, "chats", selectedChat.id), {
        name: editGroupName.trim(),
        description: editGroupDesc.trim()
      });
      setIsEditingGroupInfo(false);
      toast.success("Group info saved!");
    } catch (err) {
      toast.error("Failed to save group info");
    }
  };

  const confirmAdminAction = async () => {
    if (!adminActionModal || !selectedChat) return;
    const { type, memberId } = adminActionModal;

    if (type === 'promote') {
      const updatedAdmins = Array.from(new Set([...(selectedChat.admins || []), memberId]));
      setSelectedChat(prev => prev ? { ...prev, admins: updatedAdmins } : null);
      setChats(prev => prev.map(c => c.id === selectedChat.id ? { ...c, admins: updatedAdmins } : c));
      setAdminActionModal(null);

      await updateDoc(doc(db, "chats", selectedChat.id), {
        admins: arrayUnion(memberId)
      }).catch(console.error);
    } else {
      const updatedAdmins = (selectedChat.admins || []).filter((id: string) => id !== memberId);
      setSelectedChat(prev => prev ? { ...prev, admins: updatedAdmins } : null);
      setChats(prev => prev.map(c => c.id === selectedChat.id ? { ...c, admins: updatedAdmins } : c));
      setAdminActionModal(null);

      await updateDoc(doc(db, "chats", selectedChat.id), {
        admins: arrayRemove(memberId)
      }).catch(console.error);
    }
  };

  const confirmRemoveMember = async () => {
    if (!memberToRemove || !selectedChat) return;
    const memberId = memberToRemove.id;
    const updatedMembers = (selectedChat.members || []).filter((id: string) => id !== memberId);
    const updatedAdmins = (selectedChat.admins || []).filter((id: string) => id !== memberId);

    // Instantly update local UI state (0ms latency)
    setSelectedChat(prev => prev ? { ...prev, members: updatedMembers, admins: updatedAdmins } : null);
    setChats(prev => prev.map(c => c.id === selectedChat.id ? { ...c, members: updatedMembers, admins: updatedAdmins } : c));
    setMemberToRemove(null);

    // Persist to Firestore silently without toasts
    try {
      await updateDoc(doc(db, "chats", selectedChat.id), {
        members: arrayRemove(memberId),
        admins: arrayRemove(memberId)
      });
    } catch (err) {
      console.error("Failed to remove member:", err);
    }
  };

  const handleToggleOnlyAdminsCanSend = async () => {
    if (!selectedChat) return;
    const nextState = !selectedChat.onlyAdminsCanSend;

    setSelectedChat(prev => prev ? { ...prev, onlyAdminsCanSend: nextState } : null);
    setChats(prev => prev.map(c => c.id === selectedChat.id ? { ...c, onlyAdminsCanSend: nextState } : c));

    await updateDoc(doc(db, "chats", selectedChat.id), {
      onlyAdminsCanSend: nextState
    }).catch(console.error);
  };

  const handleToggleAllowMembersToAddOthers = async () => {
    if (!selectedChat || !isUserAdmin) return;
    const nextState = !selectedChat.allowMembersToAddOthers;

    setSelectedChat(prev => prev ? { ...prev, allowMembersToAddOthers: nextState } : null);
    setChats(prev => prev.map(c => c.id === selectedChat.id ? { ...c, allowMembersToAddOthers: nextState } : c));

    await updateDoc(doc(db, "chats", selectedChat.id), {
      allowMembersToAddOthers: nextState
    }).catch(console.error);

    toast.success(nextState ? "All members can now add people" : "Only admins can add people");
  };

  const handleDeleteGroupOrCommunity = async () => {
    if (!selectedChat || !isUserAdmin) return;
    const chatId = selectedChat.id;
    const chatType = selectedChat.type;

    try {
      // 1. Delete all messages in the group subcollection
      const msgsSnap = await getDocs(collection(db, "chats", chatId, "messages"));
      const batchDeletes = msgsSnap.docs.map(docSnap => deleteDoc(doc(db, "chats", chatId, "messages", docSnap.id)));
      await Promise.all(batchDeletes);

      // 2. Delete parent chat document
      await deleteDoc(doc(db, "chats", chatId));

      // 3. Clear local state and close modals
      setSelectedChat(null);
      setShowInfoDrawer(false);
      setShowDeleteGroupPrompt(false);
      setMobileView('list');
      toast.success(`${chatType === 'group' ? 'Group' : 'Community'} deleted`);
    } catch (err) {
      console.error("Failed to delete chat:", err);
      toast.error("Failed to delete group");
    }
  };

  // In-Chat Search Handlers
  const handleInChatSearch = (queryStr: string) => {
    setInChatSearchQuery(queryStr);
    if (!queryStr.trim()) {
      setInChatSearchResults([]);
      setInChatSearchIndex(0);
      return;
    }

    const q = queryStr.toLowerCase();
    const matched = messages.filter(m => 
      !m.isDeleted && m.content && m.content.toLowerCase().includes(q)
    );

    setInChatSearchResults(matched);

    if (matched.length > 0) {
      // Focus on the most recent match first (bottom-most match in chat window)
      const lastIdx = matched.length - 1;
      setInChatSearchIndex(lastIdx);
      handleScrollToMessage(matched[lastIdx].id);
    } else {
      setInChatSearchIndex(0);
    }
  };

  // Up Arrow: Navigate UPWARDS to older messages (towards top of chat view / index 0)
  const handleInChatSearchUp = () => {
    if (inChatSearchResults.length === 0) return;
    if (inChatSearchIndex > 0) {
      const nextIdx = inChatSearchIndex - 1;
      setInChatSearchIndex(nextIdx);
      handleScrollToMessage(inChatSearchResults[nextIdx].id);
    }
  };

  // Down Arrow: Navigate DOWNWARDS to newer messages (towards bottom of chat view / last index)
  const handleInChatSearchDown = () => {
    if (inChatSearchResults.length === 0) return;
    if (inChatSearchIndex < inChatSearchResults.length - 1) {
      const nextIdx = inChatSearchIndex + 1;
      setInChatSearchIndex(nextIdx);
      handleScrollToMessage(inChatSearchResults[nextIdx].id);
    }
  };

  // Clear Chat Handler
  const handleClearChat = async () => {
    if (!selectedChat) return;
    try {
      const clearTimestamp = new Date().toISOString();

      // 1. Immediately clear local messages state (0ms latency)
      setMessages([]);
      setShowClearChatPrompt(false);
      setShowHeaderThreeDotMenu(false);

      // 2. Update clearedTimestamps in chat document for this user (WhatsApp style)
      const updatedChatData = {
        [`clearedTimestamps.${user.uid}`]: clearTimestamp,
        clearedTimestamps: {
          ...(selectedChat.clearedTimestamps || {}),
          [user.uid]: clearTimestamp
        }
      };

      setSelectedChat(prev => prev ? { ...prev, ...updatedChatData } : null);
      setChats(prev => prev.map(c => c.id === selectedChat.id ? { ...c, ...updatedChatData } : c));

      await updateDoc(doc(db, "chats", selectedChat.id), {
        [`clearedTimestamps.${user.uid}`]: clearTimestamp
      });

      // 3. Best-effort delete subcollection docs (without failing if permission denied for other users' msgs)
      try {
        const msgsSnap = await getDocs(collection(db, "chats", selectedChat.id, "messages"));
        await Promise.allSettled(msgsSnap.docs.map(d => deleteDoc(doc(db, "chats", selectedChat.id, "messages", d.id))));
      } catch (e) {
        console.log("Subcollection doc cleanup warning:", e);
      }

      toast.success("Chat cleared");
    } catch (err) {
      console.error("Failed to clear chat:", err);
      toast.error("Failed to clear chat");
    }
  };

  // Exit Group / Community Handler
  const handleExitGroup = async () => {
    if (!selectedChat) return;
    try {
      const chatIdToExit = selectedChat.id;
      const isGroup = selectedChat.type === 'group';

      // 1. Immediately update local state (0ms latency)
      setSelectedChat(null);
      setChats(prev => prev.filter(c => c.id !== chatIdToExit));
      setMobileView('list');
      setShowExitGroupPrompt(false);
      setShowHeaderThreeDotMenu(false);

      // 2. Remove user from members and admins in Firestore
      await updateDoc(doc(db, "chats", chatIdToExit), {
        members: arrayRemove(user.uid),
        admins: arrayRemove(user.uid)
      });

      toast.success(isGroup ? "Left group" : "Left community");
    } catch (err) {
      console.error("Failed to exit:", err);
      toast.error("Failed to exit");
    }
  };

  // Block User Handler
  const handleBlockUser = async () => {
    if (!selectedChat || selectedChat.type !== 'private' || !selectedChat.otherUser?.id) return;
    const targetUserId = selectedChat.otherUser.id;

    try {
      setBlockedUsersList(prev => [...prev, targetUserId]);
      const updatedChat = {
        ...selectedChat,
        blockedBy: [...(selectedChat.blockedBy || []), user.uid]
      };
      setSelectedChat(updatedChat);
      setChats(prev => prev.map(c => c.id === selectedChat.id ? updatedChat : c));
      setShowBlockUserPrompt(false);
      setShowHeaderThreeDotMenu(false);

      await updateDoc(doc(db, "users", user.uid), {
        blockedUsers: arrayUnion(targetUserId)
      });
      await updateDoc(doc(db, "chats", selectedChat.id), {
        blockedBy: arrayUnion(user.uid)
      });

      toast.success(`Blocked ${selectedChat.otherUser.name || 'user'}`);
    } catch (err) {
      console.error("Failed to block user:", err);
      toast.error("Failed to block user");
    }
  };

  // Unblock User Handler
  const handleUnblockUser = async () => {
    if (!selectedChat || selectedChat.type !== 'private' || !selectedChat.otherUser?.id) return;
    const targetUserId = selectedChat.otherUser.id;

    try {
      setBlockedUsersList(prev => prev.filter(id => id !== targetUserId));
      const updatedChat = {
        ...selectedChat,
        blockedBy: (selectedChat.blockedBy || []).filter((id: string) => id !== user.uid)
      };
      setSelectedChat(updatedChat);
      setChats(prev => prev.map(c => c.id === selectedChat.id ? updatedChat : c));
      setShowUnblockUserPrompt(false);
      setShowHeaderThreeDotMenu(false);

      await updateDoc(doc(db, "users", user.uid), {
        blockedUsers: arrayRemove(targetUserId)
      });
      await updateDoc(doc(db, "chats", selectedChat.id), {
        blockedBy: arrayRemove(user.uid)
      });

      toast.success(`Unblocked ${selectedChat.otherUser.name || 'user'}`);
    } catch (err) {
      console.error("Failed to unblock user:", err);
      toast.error("Failed to unblock user");
    }
  };

  // Check if current private chat recipient is blocked
  const isOtherUserBlocked = Boolean(
    selectedChat?.type === 'private' && 
    selectedChat?.otherUser?.id && 
    (blockedUsersList.includes(selectedChat.otherUser.id) || selectedChat.blockedBy?.includes(user.uid))
  );

  // Disappearing Messages Handler
  const handleSetDisappearingMessages = async (timerValue: '24h' | '7d' | '90d' | 'off') => {
    if (!selectedChat) return;

    // Check group/community permission: only admin can change
    if (selectedChat.type !== 'private' && !isUserAdmin) {
      toast.error("Only admins can change disappearing messages in this group");
      return;
    }

    let seconds = 0;
    if (timerValue === '24h') seconds = 24 * 60 * 60;
    else if (timerValue === '7d') seconds = 7 * 24 * 60 * 60;
    else if (timerValue === '90d') seconds = 90 * 24 * 60 * 60;

    const updatedData = {
      disappearingTimer: timerValue,
      disappearingTimerSeconds: seconds
    };

    // Update local state instantly (0ms latency)
    setSelectedChat(prev => prev ? { ...prev, ...updatedData } : null);
    setChats(prev => prev.map(c => c.id === selectedChat.id ? { ...c, ...updatedData } : c));
    setShowDisappearingMessagesModal(false);

    try {
      await updateDoc(doc(db, "chats", selectedChat.id), updatedData);
    } catch (err) {
      console.error("Failed to update disappearing messages:", err);
    }
  };
  const [messageLimit, setMessageLimit] = useState<number>(40);
  const [isScrollingChat, setIsScrollingChat] = useState<boolean>(false);
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState<boolean>(false);
  const chatScrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleChatScroll = () => {
    setIsScrollingChat(true);
    if (chatScrollTimeoutRef.current) {
      clearTimeout(chatScrollTimeoutRef.current);
    }
    chatScrollTimeoutRef.current = setTimeout(() => {
      setIsScrollingChat(false);
    }, 1500);

    if (chatScrollContainerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = chatScrollContainerRef.current;
      const isScrolledUp = scrollHeight - scrollTop - clientHeight > 180;
      setShowScrollBottomBtn(isScrolledUp);
    }
  };

  const scrollToBottomSmooth = () => {
    if (chatScrollContainerRef.current) {
      chatScrollContainerRef.current.scrollTo({
        top: chatScrollContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    setMessageLimit(40);
  }, [selectedChat?.id]);

  useEffect(() => {
    if (!showHeaderThreeDotMenu) return;
    const handleOutsideClick = () => {
      setShowHeaderThreeDotMenu(false);
      setShowMoreSubmenu(false);
    };
    const timer = setTimeout(() => {
      window.addEventListener('click', handleOutsideClick);
      window.addEventListener('touchstart', handleOutsideClick);
    }, 50);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('click', handleOutsideClick);
      window.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [showHeaderThreeDotMenu]);

  useEffect(() => {
    if (!showMediaCaptionEmojiPicker) return;
    const handleOutsideClick = () => setShowMediaCaptionEmojiPicker(false);
    const timer = setTimeout(() => {
      window.addEventListener('click', handleOutsideClick);
      window.addEventListener('touchstart', handleOutsideClick);
    }, 50);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('click', handleOutsideClick);
      window.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [showMediaCaptionEmojiPicker]);
  const selectedMessageForAction = selectedMessages.length > 0 ? selectedMessages[0] : null;
  const setSelectedMessageForAction = (msg: any) => {
    if (msg === null) setSelectedMessages([]);
    else setSelectedMessages([msg]);
  };
  const [showDeletePrompt, setShowDeletePrompt] = useState<boolean>(false);
  const [showMessageInfoModal, setShowMessageInfoModal] = useState<boolean>(false);
  const [showReactionsModal, setShowReactionsModal] = useState<any | null>(null);
  const [showMoreActionsMenu, setShowMoreActionsMenu] = useState<boolean>(false);
  const touchStartPosRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const longPressTimerRef = useRef<any>(null);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const isRecordingVideoRef = useRef(false);
  const videoChunksRef = useRef<Blob[]>([]);
  const [videoDuration, setVideoDuration] = useState(0);
  const videoRecorderRef = useRef<MediaRecorder | null>(null);
  const videoTimerRef = useRef<any>(null);
  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!showEmojiPicker) {
      setActiveEmojiTab('All');
      setEmojiSearch('');
      if (emojiScrollContainerRef.current) {
        emojiScrollContainerRef.current.scrollTop = 0;
      }
    }
  }, [showEmojiPicker]);

  useEffect(() => {
    if (!quickReactionMessageId) return;
    const handleOutsideClick = () => {
      setQuickReactionMessageId(null);
    };
    const timer = setTimeout(() => {
      window.addEventListener('click', handleOutsideClick);
      window.addEventListener('touchstart', handleOutsideClick);
    }, 50);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('click', handleOutsideClick);
      window.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [quickReactionMessageId]);

  const getFilteredEmojis = () => {
    const query = emojiSearch.toLowerCase().trim();
    if (!query) return EMOJI_DB;
    return EMOJI_DB.filter(e => 
      e.tags.toLowerCase().includes(query) ||
      e.category.toLowerCase().includes(query)
    );
  };

  const handleCategoryTabClick = (cat: string) => {
    setActiveEmojiTab(cat);
    isManualScrollingRef.current = true;
    const container = emojiScrollContainerRef.current;
    if (cat === 'All') {
      if (container) {
        container.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      const target = document.getElementById(`emoji-sec-${cat}`);
      if (container && target) {
        container.scrollTo({
          top: target.offsetTop - container.offsetTop,
          behavior: 'smooth'
        });
      }
    }
    setTimeout(() => {
      isManualScrollingRef.current = false;
    }, 400);
  };

  const handleEmojiScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (emojiSearch || isManualScrollingRef.current) return;
    const container = e.currentTarget;
    const containerTop = container.offsetTop;
    const scrollTop = container.scrollTop;
    
    if (scrollTop < 10) {
      if (activeEmojiTab !== 'All') {
        setActiveEmojiTab('All');
      }
      return;
    }
    
    let currentCat = activeEmojiTab;
    for (const cat of EMOJI_CATEGORIES) {
      const target = document.getElementById(`emoji-sec-${cat}`);
      if (target) {
        const targetTop = target.offsetTop - containerTop;
        if (scrollTop >= targetTop - 20) {
          currentCat = cat;
        }
      }
    }
    if (currentCat !== activeEmojiTab) {
      setActiveEmojiTab(currentCat);
    }
  };

  const handleEmojiButtonToggle = () => {
    if (showEmojiPicker) {
      setShowEmojiPicker(false);
      setTimeout(() => {
        messageInputRef.current?.focus();
      }, 50);
    } else {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setShowEmojiPicker(true);
    }
  };

  const handleInputFocus = () => {
    setShowEmojiPicker(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      // If clicking the emoji button, do nothing (let the button's onClick toggle it)
      if (emojiButtonRef.current && emojiButtonRef.current.contains(event.target as Node)) {
        return;
      }
      if (attachmentRef.current && !attachmentRef.current.contains(event.target as Node)) {
        setAttachmentMenuOpen(false);
      }
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Voice Note Recording
  const [isRecording, setIsRecording] = useState(false);
  const [isRecordingPaused, setIsRecordingPaused] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const durationRef = useRef(0);
  const recordingStreamRef = useRef<MediaStream | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatScrollContainerRef = useRef<HTMLDivElement>(null);
  const activeChatIdRef = useRef<string | null>(null);

  // Instant scroll position to bottom for all messages & media
  const forceScrollToBottom = () => {
    const container = chatScrollContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  };

  useLayoutEffect(() => {
    if (selectedChat) {
      activeChatIdRef.current = selectedChat.id;
      forceScrollToBottom();
      requestAnimationFrame(forceScrollToBottom);
      const t1 = setTimeout(forceScrollToBottom, 30);
      const t2 = setTimeout(forceScrollToBottom, 100);
      const t3 = setTimeout(forceScrollToBottom, 300);
      const t4 = setTimeout(forceScrollToBottom, 600);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        clearTimeout(t4);
      };
    }
  }, [selectedChat?.id, messages.length, loadingMessages]);

  // Camera Helper Functions
  const startCameraStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, 
        audio: true 
      });
      setCameraStream(stream);
      if (cameraVideoRef.current) {
        cameraVideoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn("WebRTC camera access unavailable, using native camera picker:", err);
      setShowCameraModal(false);
      cameraInputRef.current?.click();
    }
  };

  const stopCameraStream = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    if (videoTimerRef.current) {
      clearInterval(videoTimerRef.current);
      videoTimerRef.current = null;
    }
    setIsRecordingVideo(false);
    setVideoDuration(0);
  };

  const closeCameraModal = () => {
    stopCameraStream();
    setShowCameraModal(false);
    setCapturedMedia(null);
    setMediaCaption('');
    setIsCameraTargetStatus(false);
    setIsMediaViewOnce(false);
  };

  useEffect(() => {
    if (showCameraModal && !capturedMedia) {
      startCameraStream();
    } else if (!showCameraModal) {
      stopCameraStream();
    }
    return () => {
      stopCameraStream();
    };
  }, [showCameraModal, capturedMedia]);

  const handleCameraIconClick = () => {
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
      cameraInputRef.current?.click();
    } else {
      setShowCameraModal(true);
    }
  };

  const takePhoto = () => {
    const video = cameraVideoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          setCapturedMedia({ blob, url, type: 'image' });
        }
      }, 'image/jpeg', 0.92);
    }
  };

  const startCameraVideoRecording = () => {
    if (!cameraStream || isRecordingVideoRef.current) return;
    try {
      videoChunksRef.current = [];
      let mimeType = 'video/webm';
      if (typeof MediaRecorder !== 'undefined') {
        if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9')) {
          mimeType = 'video/webm;codecs=vp9';
        } else if (MediaRecorder.isTypeSupported('video/webm')) {
          mimeType = 'video/webm';
        } else if (MediaRecorder.isTypeSupported('video/mp4')) {
          mimeType = 'video/mp4';
        }
      }

      const recorder = new MediaRecorder(cameraStream, { mimeType });
      videoRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          videoChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const chunks = videoChunksRef.current;
        if (chunks.length > 0) {
          const videoBlob = new Blob(chunks, { type: mimeType });
          const url = URL.createObjectURL(videoBlob);
          setCapturedMedia({ blob: videoBlob, url, type: 'video' });
        }
      };

      recorder.start(100);
      isRecordingVideoRef.current = true;
      setIsRecordingVideo(true);
      setVideoDuration(0);

      if (videoTimerRef.current) clearInterval(videoTimerRef.current);
      videoTimerRef.current = setInterval(() => {
        setVideoDuration(prev => {
          if (prev >= 59) {
            stopCameraVideoRecording();
            toast.info("Maximum 1 minute (60s) video limit reached.");
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      console.error("Video recording error:", err);
      isRecordingVideoRef.current = false;
      setIsRecordingVideo(false);
    }
  };

  const stopCameraVideoRecording = () => {
    isRecordingVideoRef.current = false;
    setIsRecordingVideo(false);

    if (videoTimerRef.current) {
      clearInterval(videoTimerRef.current);
      videoTimerRef.current = null;
    }

    const recorder = videoRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch (err) {
        console.error("Error stopping recorder:", err);
      }
    }

    setTimeout(() => {
      const chunks = videoChunksRef.current;
      if (chunks.length > 0) {
        const mimeType = recorder?.mimeType || 'video/webm';
        const videoBlob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(videoBlob);
        setCapturedMedia({ blob: videoBlob, url, type: 'video' });
      }
    }, 50);
  };

  const toggleCameraVideoRecording = () => {
    if (isRecordingVideoRef.current) {
      stopCameraVideoRecording();
    } else {
      startCameraVideoRecording();
    }
  };

  const retakeCapturedMedia = () => {
    if (capturedMedia?.url) {
      URL.revokeObjectURL(capturedMedia.url);
    }
    setCapturedMedia(null);
    setMediaCaption('');
    setMediaRotation(0);
    startCameraStream();
  };

  const sendCapturedMedia = async () => {
    if (!capturedMedia) return;
    const { blob, url: mediaUrl, type } = capturedMedia;
    const caption = mediaCaption.trim();
    try {
      const targetUrl = (blob && blob.size > 0) ? URL.createObjectURL(blob) : mediaUrl;

      // Smart Status Handling: Route live photo/video to status reel
      if (isCameraTargetStatus) {
        const fileExtension = type === 'video' ? 'mp4' : 'jpg';
        const fileMime = type === 'video' ? 'video/mp4' : 'image/jpeg';
        const file = new File([blob], `status_camera_${Date.now()}.${fileExtension}`, { type: fileMime });
        
        const newItem = {
          file,
          previewUrl: targetUrl,
          type: (type === 'video' ? 'video' : 'image') as 'image' | 'video',
          caption: caption || '',
          isViewOnce: false,
          filter: 'none' as PhotoFilterType,
          rotation: 0
        };

        setStatusFilesList(prev => {
          const updated = [...prev, newItem];
          if (updated.length === 1) {
            setActiveStatusFileIndex(0);
            setStatusFile(file);
            setStatusFilePreview(targetUrl);
            setStatusCreateType(newItem.type);
            setStatusCaption(newItem.caption);
            setIsStatusViewOnce(false);
            setImageFilter('none');
          }
          return updated;
        });

        closeCameraModal();
        setIsCameraTargetStatus(false);
        setShowCreateStatusModal(true);
        return;
      }

      // If no active chat is open, open Friends Selection Modal to choose recipient
      if (!selectedChat) {
        setForwardMessage({
          content: caption || (type === 'video' ? '🎥 Video' : '📷 Photo'),
          mediaType: type,
          mediaUrl: targetUrl,
          isViewOnce: isMediaViewOnce
        });
        closeCameraModal();
        return;
      }

      const trimMeta = (type === 'video' && (videoTrim.start > 0 || videoTrim.end < 100)) ? { videoTrim: { start: videoTrim.start, end: videoTrim.end } } : {};
      closeCameraModal();
      setSelectedMessageForAction(null);

      const docRef = await sendMessage(
        caption, 
        type, 
        targetUrl,
        trimMeta,
        isMediaViewOnce
      );

      if (docRef && selectedChat && blob && blob.size > 0) {
        const chatId = selectedChat.id;
        uploadToCloudflare(blob).then(async (permanentUrl) => {
          await updateDoc(doc(db, "chats", chatId, "messages", docRef.id), {
            mediaUrl: permanentUrl
          });
        }).catch(err => {
          console.error("Background camera upload failed:", err);
        });
      }
      forceScrollToBottom();
    } catch (err) {
      console.error("Send camera media error:", err);
    }
  };

  const handleCameraUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVid = file.type.startsWith('video');
    const mediaType: 'image' | 'video' = isVid ? 'video' : 'image';
    const localUrl = URL.createObjectURL(file);
    setCapturedMedia({
      blob: file,
      url: localUrl,
      type: mediaType
    });
    setMediaCaption('');
    setVideoTrim({ start: 0, end: 100 });
    setMediaRotation(0);
    setIsMediaViewOnce(false);
    setShowCameraModal(true);
  };

  // 1. Fetch current user profile
  useEffect(() => {
    const unsub = onSnapshot(doc(db, "users", user.uid), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setCurrentUserProfile({
          id: docSnap.id,
          showActiveStatus: data.showActiveStatus !== false, // default to true
          ...data
        });
      }
    });
    return () => unsub();
  }, [user.uid]);

  // 2. Fetch friends list (follows + user fallbacks)
  useEffect(() => {
    const followingQuery = query(collection(db, "follows"), where("followerId", "==", user.uid));
    const followersQuery = query(collection(db, "follows"), where("followedId", "==", user.uid));

    const unsubFollows = onSnapshot(followingQuery, (followingSnap) => {
      const followingIds = new Set(followingSnap.docs.map(d => d.data().followedId));

      const unsubFollowers = onSnapshot(followersQuery, async (followersSnap) => {
        const followerIds = followersSnap.docs.map(d => d.data().followerId);
        const allTargetIds = Array.from(new Set([...followerIds, ...Array.from(followingIds)]));

        if (allTargetIds.length === 0) {
          // Fallback: fetch recent users except self
          const allUsersSnap = await getDocs(query(collection(db, "users"), limitToLast(20)));
          const userList = allUsersSnap.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .filter(u => u.id !== user.uid);
          setFriends(userList);
          return;
        }

        // Chunk into batches of 10 for Firestore 'in' query
        const chunks = [];
        for (let i = 0; i < allTargetIds.length; i += 10) {
          chunks.push(allTargetIds.slice(i, i + 10));
        }

        const fetchedUsers: any[] = [];
        for (const chunk of chunks) {
          const usersQuery = query(collection(db, "users"), where(documentId(), "in", chunk));
          const usersSnap = await getDocs(usersQuery);
          usersSnap.docs.forEach(d => {
            const uData = { id: d.id, ...d.data() };
            fetchedUsers.push(uData);
            userProfileCache[d.id] = uData;
          });
        }

        setFriends(fetchedUsers);
      });

      return () => unsubFollowers();
    });

    return () => unsubFollows();
  }, [user.uid]);

  // 3. Fetch RTDB presence statuses
  useEffect(() => {
    const statusRef = rtdbRef(rtdb, 'status');
    const unsubRTDB = onValue(statusRef, (snapshot) => {
      const statuses = snapshot.val() || {};
      const mapped: Record<string, boolean> = {};
      Object.entries(statuses).forEach(([uid, data]: [string, any]) => {
        mapped[uid] = data.isOnline;
      });
      setOnlineStatuses(mapped);
    });
    return () => unsubRTDB();
  }, []);

  // 3.5 Real-time 24h WhatsApp Status Listener & Automatic Purge Routine
  useEffect(() => {
    if (!user?.uid) return;

    // Instant 0ms pre-hydration from localStorage cache
    try {
      const cached = localStorage.getItem(`sp_statuses_cache_${user.uid}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        const now = Date.now();
        const valid = parsed.filter((item: WhatsAppStatusItem) => item.expiresAt > now && (now - item.createdAt < 24 * 60 * 60 * 1000));
        if (valid.length > 0) setAllStatuses(valid);
      }
    } catch (e) {}

    const statusesRef = collection(db, "statuses");

    const unsubStatuses = onSnapshot(statusesRef, async (snapshot) => {
      const now = Date.now();
      const items: WhatsAppStatusItem[] = [];
      const expiredDocs: { id: string; mediaUrl?: string }[] = [];

      snapshot.docs.forEach(docSnap => {
        const data = docSnap.data() as WhatsAppStatusItem;
        const statusItem = { id: docSnap.id, ...data };
        
        // 24-hour expiration check (expiresAt <= now or older than 24 hours)
        if (statusItem.expiresAt <= now || (now - statusItem.createdAt >= 24 * 60 * 60 * 1000)) {
          expiredDocs.push({ id: statusItem.id, mediaUrl: statusItem.mediaUrl });
        } else {
          items.push(statusItem);
        }
      });

      setAllStatuses(items);
      try {
        localStorage.setItem(`sp_statuses_cache_${user.uid}`, JSON.stringify(items));
      } catch (e) {}

      // AUTO-PURGE EXPIRED STATUSES (Clears from Database & Cloud Storage permanently)
      if (expiredDocs.length > 0) {
        for (const expired of expiredDocs) {
          try {
            if (expired.mediaUrl) {
              await deleteFromCloudflare(expired.mediaUrl);
            }
            await deleteDoc(doc(db, "statuses", expired.id));
          } catch (e) {
            console.warn("Failed auto-purge expired status:", e);
          }
        }
      }
    });

    return () => unsubStatuses();
  }, [user?.uid]);

  // 3.6 Eager preloading for 0ms instant story slide transitions
  useEffect(() => {
    if (!activeViewerStack) return;
    activeViewerStack.items.forEach(item => {
      if (item.type === 'image' && item.mediaUrl) {
        const img = new Image();
        img.src = item.mediaUrl;
      }
    });
  }, [activeViewerStack]);

  // Group statuses into user stacks
  const userStatusStacks = useMemo(() => {
    const grouped: Record<string, WhatsAppStatusItem[]> = {};
    allStatuses.forEach(item => {
      // Hide View Once items that current user has already viewed (unless owner)
      const isAlreadyViewedOnce = item.isViewOnce && (item.viewers || []).includes(user.uid) && item.userId !== user.uid;
      if (!isAlreadyViewedOnce) {
        if (!grouped[item.userId]) grouped[item.userId] = [];
        grouped[item.userId].push(item);
      }
    });

    const stacks: UserStatusStack[] = [];

    Object.entries(grouped).forEach(([uid, items]) => {
      items.sort((a, b) => a.createdAt - b.createdAt);
      const latestItem = items[items.length - 1];
      const hasUnviewed = items.some(i => !(i.viewers || []).includes(user.uid));

      stacks.push({
        userId: uid,
        userName: latestItem.userName || 'User',
        userNickname: latestItem.userNickname,
        userAvatar: latestItem.userAvatar,
        items,
        hasUnviewed,
        latestTime: latestItem.createdAt
      });
    });

    // Sort: My status first, then unviewed updates, then viewed updates
    stacks.sort((a, b) => {
      if (a.userId === user.uid) return -1;
      if (b.userId === user.uid) return 1;
      if (a.hasUnviewed && !b.hasUnviewed) return -1;
      if (!a.hasUnviewed && b.hasUnviewed) return 1;
      return b.latestTime - a.latestTime;
    });

    return stacks;
  }, [allStatuses, user.uid]);

  const myStatusStack = userStatusStacks.find(s => s.userId === user.uid);
  const otherStatusStacks = userStatusStacks.filter(s => s.userId !== user.uid);

  // Synchronously reset progress before browser paint on slide transition
  useLayoutEffect(() => {
    setStatusProgress(0);
  }, [activeStatusIndex, activeViewerStack?.userId]);

  // Status Viewer Slide Auto-advance Timer & Mark Viewed
  useEffect(() => {
    if (!activeViewerStack) return;

    const currentItem = activeViewerStack.items[activeStatusIndex];
    if (currentItem) {
      markStatusViewed(currentItem);
    }

    if (isStatusPaused) return;

    // For Text and Image statuses, run a 60fps 5-second progress bar timer
    if (currentItem && (currentItem.type === 'text' || currentItem.type === 'image')) {
      const duration = 5000;
      const intervalMs = 16;
      const step = (intervalMs / duration) * 100;

      const timer = setInterval(() => {
        if (isStatusPaused) return;
        setStatusProgress(prev => {
          if (prev + step >= 100) {
            clearInterval(timer);
            setStatusProgress(0);
            if (activeStatusIndex < activeViewerStack.items.length - 1) {
              setActiveStatusIndex(i => i + 1);
            } else {
              const currentStackIndex = userStatusStacks.findIndex(s => s.userId === activeViewerStack.userId);
              if (currentStackIndex !== -1 && currentStackIndex < userStatusStacks.length - 1) {
                const nextStack = userStatusStacks[currentStackIndex + 1];
                setActiveViewerStack(nextStack);
                setActiveStatusIndex(0);
              } else {
                setActiveViewerStack(null);
                setActiveStatusIndex(0);
              }
            }
            return 0;
          }
          return prev + step;
        });
      }, intervalMs);

      return () => {
        clearInterval(timer);
      };
    }
  }, [activeViewerStack, activeStatusIndex, isStatusPaused, userStatusStacks]);

  // Audio Recording for Voice Note Status
  const startStatusAudioRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      statusAudioChunksRef.current = [];
      setStatusAudioTimer(0);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) statusAudioChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(statusAudioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setStatusAudioBlob(blob);
        setStatusAudioUrl(url);
        stream.getTracks().forEach(t => t.stop());
      };

      recorder.start();
      statusMediaRecorderRef.current = recorder;
      setIsRecordingStatusAudio(true);

      statusTimerIntervalRef.current = setInterval(() => {
        setStatusAudioTimer(prev => prev + 1);
      }, 1000);
    } catch (e) {
      toast.error("Microphone access failed");
    }
  };

  const stopStatusAudioRecording = () => {
    if (statusMediaRecorderRef.current && isRecordingStatusAudio) {
      statusMediaRecorderRef.current.stop();
      setIsRecordingStatusAudio(false);
      if (statusTimerIntervalRef.current) clearInterval(statusTimerIntervalRef.current);
    }
  };

  const resetStatusCreationState = () => {
    setShowCreateStatusModal(false);
    setStatusText('');
    setStatusCaption('');
    setStatusFile(null);
    setStatusFilePreview('');
    setStatusAudioBlob(null);
    setStatusAudioUrl('');
    setIsRecordingStatusAudio(false);
    setStatusAudioTimer(0);
    setIsStatusViewOnce(false);
    setStatusFilesList([]);
    setActiveStatusFileIndex(0);
    setStatusBgColor('from-pink-600 via-rose-600 to-purple-800');
    setStatusFontStyle('font-sans');
    setActiveStatusEditorSection('font');
    setImageFilter('none');
    setImageRotation(0);
    setCapturedMedia(null);
  };

  const handlePostStatus = async () => {
    setIsPostingStatus(true);
    try {
      // Handle Multi-Media Status Reel Batch Upload
      if (statusFilesList.length > 0) {
        for (const item of statusFilesList) {
          let fileToUpload = item.file;
          if (item.type === 'image' && item.previewUrl) {
            try {
              const bakedUrl = await exportEditedPhoto(item.previewUrl, item.filter || 'none', item.rotation || 0);
              const res = await fetch(bakedUrl);
              const blob = await res.blob();
              fileToUpload = new File([blob], `status_photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
            } catch (e) {}
          }
          const uploadedUrl = await uploadToCloudflare(fileToUpload);

          await addDoc(collection(db, "statuses"), {
            userId: user.uid,
            userName: currentUserProfile?.name || user.displayName || user.name || 'User',
            userNickname: currentUserProfile?.nickname || currentUserProfile?.username || '',
            userAvatar: currentUserProfile?.profileUrl || user.profileUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`,
            type: item.type,
            mediaUrl: uploadedUrl || '',
            caption: (item.caption || '').trim(),
            text: statusText.trim(),
            bgColor: statusBgColor,
            fontStyle: statusFontStyle,
            isViewOnce: !!item.isViewOnce,
            createdAt: Date.now(),
            expiresAt: Date.now() + 24 * 60 * 60 * 1000,
            viewers: [],
            viewerProfiles: []
          });
        }
        toast.success(`Posted ${statusFilesList.length} status update${statusFilesList.length === 1 ? '' : 's'}!`);
        resetStatusCreationState();
        return;
      }

      let mediaUrl = '';
      
      if (statusCreateType === 'image' || statusCreateType === 'video') {
        if (!statusFile) {
          toast.error("Please select a file");
          setIsPostingStatus(false);
          return;
        }
        
        let fileToUpload = statusFile;
        if (statusCreateType === 'image' && statusFilePreview) {
          try {
            const bakedUrl = await exportEditedPhoto(statusFilePreview, imageFilter, imageRotation);
            const res = await fetch(bakedUrl);
            const blob = await res.blob();
            fileToUpload = new File([blob], `status_photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
          } catch (e) {}
        }

        mediaUrl = await uploadToCloudflare(fileToUpload);
      } else if (statusCreateType === 'audio') {
        if (!statusAudioBlob) {
          toast.error("Please record a voice note");
          setIsPostingStatus(false);
          return;
        }
        mediaUrl = await uploadToCloudflare(statusAudioBlob);
      } else if (statusCreateType === 'text') {
        if (!statusText.trim()) {
          toast.error("Please type a status message");
          setIsPostingStatus(false);
          return;
        }
      }

      const now = Date.now();
      const expiresAt = now + 24 * 60 * 60 * 1000;

      const statusData = {
        userId: user.uid,
        userName: currentUserProfile?.name || user.displayName || user.name || 'User',
        userNickname: currentUserProfile?.nickname || currentUserProfile?.username || '',
        userAvatar: currentUserProfile?.profileUrl || user.profileUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`,
        type: statusCreateType,
        mediaUrl: mediaUrl || '',
        caption: statusCaption.trim(),
        text: statusText.trim(),
        bgColor: statusBgColor,
        fontStyle: statusFontStyle,
        isViewOnce: isStatusViewOnce,
        createdAt: now,
        expiresAt: expiresAt,
        viewers: [],
        viewerProfiles: []
      };

      await addDoc(collection(db, "statuses"), statusData);
      toast.success("Status posted! Disappears in 24 hours.");
      resetStatusCreationState();
    } catch (err) {
      console.error("Failed to post status:", err);
      toast.error("Failed to post status");
    } finally {
      setIsPostingStatus(false);
    }
  };

  const handleDeleteStatus = async (statusItem: WhatsAppStatusItem) => {
    if (!window.confirm("Delete this status update? It will be removed for everyone immediately.")) return;
    try {
      if (statusItem.mediaUrl) {
        await deleteFromCloudflare(statusItem.mediaUrl);
      }
      await deleteDoc(doc(db, "statuses", statusItem.id));
      toast.success("Status deleted");

      if (activeViewerStack) {
        const remaining = activeViewerStack.items.filter(i => i.id !== statusItem.id);
        if (remaining.length === 0) {
          setActiveViewerStack(null);
        } else {
          setActiveViewerStack({
            ...activeViewerStack,
            items: remaining
          });
          setActiveStatusIndex(prev => Math.min(prev, remaining.length - 1));
        }
      }
    } catch (e) {
      console.error("Delete status error:", e);
      toast.error("Failed to delete status");
    }
  };

  const markStatusViewed = async (statusItem: WhatsAppStatusItem) => {
    if (!user?.uid || !statusItem?.id) return;
    // DO NOT mark the owner of the status as a viewer of their own status
    if (statusItem.userId === user.uid) return;
    if ((statusItem.viewers || []).includes(user.uid)) return;

    try {
      const statusRef = doc(db, "statuses", statusItem.id);
      const viewerProfile = {
        uid: user.uid,
        name: currentUserProfile?.nickname || currentUserProfile?.username || currentUserProfile?.name || user.name || 'User',
        avatar: currentUserProfile?.profileUrl || user.profileUrl || '',
        viewedAt: Date.now()
      };

      await updateDoc(statusRef, {
        viewers: arrayUnion(user.uid),
        viewerProfiles: arrayUnion(viewerProfile)
      });
    } catch (e) {
      console.error("Failed to mark status viewed:", e);
    }
  };

  const handleReplyToStatus = async (statusItem: WhatsAppStatusItem, replyMessage: string) => {
    if (!replyMessage.trim() || !activeViewerStack) return;
    
    const targetUserId = activeViewerStack.userId;
    let chat = chats.find(c => c.type === 'private' && c.members.includes(targetUserId));

    if (!chat) {
      const newChatRef = await addDoc(collection(db, "chats"), {
        type: 'private',
        members: [user.uid, targetUserId],
        lastMessage: `Replied to status: ${replyMessage}`,
        updatedAt: serverTimestamp(),
        unreadCount: { [targetUserId]: 1 }
      });
      chat = { id: newChatRef.id, type: 'private', members: [user.uid, targetUserId] };
    }

    const replyText = `Replying to status (${statusItem.type.toUpperCase()}): "${statusItem.caption || statusItem.text || 'Status'}"\n\n${replyMessage}`;

    await addDoc(collection(db, "chats", chat.id, "messages"), {
      senderId: user.uid,
      senderName: currentUserProfile?.nickname || user.name,
      text: replyText,
      type: 'text',
      timestamp: serverTimestamp(),
      readBy: [user.uid]
    });

    await updateDoc(doc(db, "chats", chat.id), {
      lastMessage: replyMessage,
      lastSenderId: user.uid,
      updatedAt: serverTimestamp(),
      [`unreadCount.${targetUserId}`]: increment(1)
    });

    toast.success("Reply sent to chat!");
    setStatusReplyText('');
  };

  // 4. Fetch Active chats (where members contains user.uid)
  useEffect(() => {
    const chatsQuery = query(
      collection(db, "chats"),
      where("members", "array-contains", user.uid)
    );

    const unsubChats = onSnapshot(chatsQuery, (snapshot) => {
      const chatList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Client-side sorting: newest/most recent chat ALWAYS at top (just like WhatsApp)
      chatList.sort((a: any, b: any) => {
        const getTime = (chat: any) => {
          if (typeof chat.lastMessage === 'object' && chat.lastMessage?.timestamp) {
            const t = new Date(chat.lastMessage.timestamp).getTime();
            if (!isNaN(t)) return t;
          }
          if (chat.lastMessageTimestamp) {
            const t = new Date(chat.lastMessageTimestamp).getTime();
            if (!isNaN(t)) return t;
          }
          if (chat.updatedAt) {
            const t = new Date(chat.updatedAt).getTime();
            if (!isNaN(t)) return t;
          }
          if (chat.createdAt) {
            const t = new Date(chat.createdAt).getTime();
            if (!isNaN(t)) return t;
          }
          return 0;
        };

        return getTime(b) - getTime(a);
      });

      // Instantly render chat list using available local & persistent cached data
      const immediateChats = chatList.map((chat: any) => {
        if (chat.type === 'private') {
          const otherUserId = chat.members.find((mId: string) => mId !== user.uid);
          if (otherUserId) {
            const otherUserObj = userProfileCache[otherUserId] || friends.find(f => f.id === otherUserId) || chat.otherUser;
            if (otherUserObj) {
              userProfileCache[otherUserId] = otherUserObj;
            }
            const nameToUse = (otherUserObj?.name && otherUserObj.name !== 'User') 
              ? otherUserObj.name 
              : (chat.name && chat.name !== 'User' ? chat.name : (otherUserObj?.name || 'User'));

            return {
              ...chat,
              name: nameToUse,
              avatar: otherUserObj?.profileUrl || chat.avatar || '',
              otherUser: otherUserObj || chat.otherUser
            };
          }
        }
        return chat;
      });

      globalChatsCache = immediateChats;
      setStoredCache(STORAGE_CHATS_KEY, immediateChats);
      setChats(immediateChats);
      setLoadingChats(false);

      // Asynchronously resolve recipient details without blocking the UI
      Promise.all(chatList.map(async (chat: any) => {
        if (chat.type === 'private') {
          const otherUserId = chat.members.find((mId: string) => mId !== user.uid);
          if (otherUserId) {
            let otherUserObj = userProfileCache[otherUserId] || friends.find(f => f.id === otherUserId);
            if (!otherUserObj) {
              try {
                const uDoc = await getDoc(doc(db, "users", otherUserId));
                if (uDoc.exists()) {
                  otherUserObj = { id: uDoc.id, ...uDoc.data() };
                  userProfileCache[otherUserId] = otherUserObj;
                }
              } catch (e) {
                // Ignore fallback error
              }
            }
            const nameToUse = (otherUserObj?.name && otherUserObj.name !== 'User') 
              ? otherUserObj.name 
              : (chat.name && chat.name !== 'User' ? chat.name : (otherUserObj?.name || 'User'));

            return {
              ...chat,
              name: nameToUse,
              avatar: otherUserObj?.profileUrl || chat.avatar || '',
              otherUser: otherUserObj || chat.otherUser
            };
          }
        }
        return chat;
      })).then(resolved => {
        setChats(resolved);
      });
    });

    return () => unsubChats();
  }, [user.uid, friends]);

  // 5. Preselected Chat Handler (when clicked on profile)
  useEffect(() => {
    if (preSelectedUserId && friends.length > 0) {
      const targetFriend = friends.find(f => f.id === preSelectedUserId);
      if (targetFriend) {
        startOrGetPrivateChat(targetFriend);
        if (onClearSelection) onClearSelection();
      }
    }
  }, [preSelectedUserId, friends, onClearSelection]);

  // 6. Listen to selected chat messages with limitToLast smart pagination & persistent caching
  useEffect(() => {
    if (!selectedChat) return;

    // Instant zero-latency display using memory + localStorage cache across reloads & slow networks
    const stored = getStoredCache(`${STORAGE_MSGS_PREFIX}${selectedChat.id}`);
    const cached = globalMessagesCache[selectedChat.id] || stored;

    if (cached && cached.length > 0) {
      globalMessagesCache[selectedChat.id] = cached;
      setMessages(cached);
      setLoadingMessages(false);
    } else {
      setLoadingMessages(true);
    }

    const messagesQuery = query(
      collection(db, "chats", selectedChat.id, "messages"),
      orderBy("timestamp", "asc"),
      limitToLast(messageLimit)
    );

    const unsubMessages = onSnapshot(messagesQuery, (snapshot) => {
      const fetchedMsgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      globalMessagesCache[selectedChat.id] = fetchedMsgs;
      setStoredCache(`${STORAGE_MSGS_PREFIX}${selectedChat.id}`, fetchedMsgs);
      setMessages(fetchedMsgs);
      setLoadingMessages(false);

      // Clear unread counts for current user when opening chat
      const counterKey = `unreadCount_${user.uid}`;
      if (selectedChat[counterKey] && selectedChat[counterKey] > 0) {
        updateDoc(doc(db, "chats", selectedChat.id), {
          [counterKey]: 0
        });
      }
    });

    return () => unsubMessages();
  }, [selectedChat?.id, messageLimit, user.uid]);

  const isUserStatusVisible = privacySettings.lastSeen !== 'nobody' && currentUserProfile?.showActiveStatus !== false;

  // Handle active status toggle
  const toggleActiveStatus = async () => {
    const isCurrentlyHidden = !isUserStatusVisible;
    const nextStatus = isCurrentlyHidden;

    if (privacySettings.lastSeen === 'nobody' && nextStatus) {
      updatePrivacySetting('lastSeen', 'everyone');
    }

    try {
      await updateDoc(doc(db, "users", user.uid), {
        showActiveStatus: nextStatus
      });
      toast.success(nextStatus ? "Active status visible" : "Active status hidden");
    } catch (e) {
      toast.error("Failed to update status preference");
    }
  };

  // Reciprocity visibility check: returns true if online status should be visible
  const isOnlineVisible = (otherUser: any) => {
    if (!otherUser) return false;
    if (!isUserStatusVisible) return false;
    if (otherUser?.showActiveStatus === false) return false;
    return onlineStatuses[otherUser.id] || false;
  };

  const handleMarkVoiceNotePlayed = async (message: any) => {
    if (!selectedChat) return;
    if (message.senderId !== user.uid && !message.played) {
      try {
        await updateDoc(doc(db, "chats", selectedChat.id, "messages", message.id), {
          played: true
        });
      } catch (e) {
        console.error("Failed to mark voice note as played:", e);
      }
    }
  };

  const getStatusText = (chat: any) => {
    if (chat.type !== 'private') {
      return `${chat.members?.length || 0} members`;
    }
    
    const otherUser = chat.otherUser;
    const isVisible = isOnlineVisible(otherUser);
    const online = onlineStatuses[otherUser?.id] || false;
    
    if (currentUserProfile?.showActiveStatus === false || otherUser?.showActiveStatus === false) {
      return ''; // Hide completely (reciprocal rule)
    }
    
    if (online) {
      return 'Online';
    }
    
    if (otherUser?.lastSeen) {
      return `Last seen ${formatLastSeen(otherUser.lastSeen)}`;
    }
    
    return 'Offline';
  };

  // Start or return a private chat between current user and a friend
  const startOrGetPrivateChat = async (friend: any) => {
    const generatedChatId = `private_${[user.uid, friend.id].sort().join('_')}`;
    
    // Check if chat document already exists locally
    let existingChat = chats.find(c => c.id === generatedChatId);
    
    if (!existingChat) {
      const chatRef = doc(db, "chats", generatedChatId);
      const chatSnap = await getDoc(chatRef);

      if (!chatSnap.exists()) {
        const newChatData = {
          type: 'private',
          members: [user.uid, friend.id],
          createdAt: serverTimestamp(),
          lastMessage: {
            content: 'Say hi! Chat started.',
            timestamp: new Date().toISOString(),
            senderId: 'system'
          },
          [`unreadCount_${user.uid}`]: 0,
          [`unreadCount_${friend.id}`]: 0
        };
        await setDoc(chatRef, newChatData);

        existingChat = {
          id: generatedChatId,
          ...newChatData,
          name: friend.name,
          avatar: friend.profileUrl || '',
          otherUser: friend
        };
      } else {
        existingChat = {
          id: generatedChatId,
          ...chatSnap.data(),
          name: friend.name,
          avatar: friend.profileUrl || '',
          otherUser: friend
        };
      }
    }

    setSelectedChat(existingChat);
    setMobileView('chat');
    setShowNewChatModal(false);
  };

  // Create group or community
  const handleCreateGroupOrCommunity = async () => {
    if (!createName.trim()) {
      toast.error("Please enter a name");
      return;
    }

    const type = showCreateModal;
    if (!type) return;

    // Check member limits
    if (type === 'group' && selectedFriendsForCreate.length > 5000) {
      toast.error("Groups cannot have more than 5,000 members.");
      return;
    }

    try {
      const allMembers = [user.uid, ...selectedFriendsForCreate];
      const unreadCountObj: Record<string, number> = {};
      allMembers.forEach(mId => {
        unreadCountObj[`unreadCount_${mId}`] = 0;
      });

      const newChatData = {
        type,
        name: createName,
        description: createDescription,
        avatar: createGroupAvatar || '',
        members: allMembers,
        admins: [user.uid],
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        lastMessage: {
          content: `${type === 'group' ? 'Group' : 'Community'} created by ${user.name}`,
          timestamp: new Date().toISOString(),
          senderId: 'system'
        },
        ...unreadCountObj
      };

      const docRef = await addDoc(collection(db, "chats"), newChatData);
      
      // Auto-open new chat
      setSelectedChat({ id: docRef.id, ...newChatData });
      
      // Reset inputs & close modals
      setCreateName('');
      setCreateDescription('');
      setCreateGroupAvatar('');
      setSelectedFriendsForCreate([]);
      setShowCreateModal(null);
      setMobileView('chat');
      toast.success(`${type === 'group' ? 'Group' : 'Community'} created successfully!`);
    } catch (e) {
      toast.error("Failed to create conversation");
    }
  };

  // 7. Send Message Core Implementation
  const sendMessage = async (
    content: string, 
    mediaType: 'text' | 'image' | 'video' | 'audio' | 'file' = 'text', 
    mediaUrl: string = '', 
    fileMeta: any = null,
    isViewOnce: boolean = false
  ) => {
    if (!selectedChat) return;

    try {
      const replyData = replyToMessage ? {
        replyTo: {
          id: replyToMessage.id,
          senderName: replyToMessage.senderNickname || replyToMessage.senderName || 'User',
          content: replyToMessage.content,
          mediaType: replyToMessage.mediaType || 'text'
        }
      } : {};

      const expiringSeconds = selectedChat.disappearingTimerSeconds || 0;
      const expiresAt = expiringSeconds > 0 
        ? new Date(Date.now() + expiringSeconds * 1000).toISOString() 
        : null;

      const messageData = {
        senderId: user.uid,
        senderName: currentUserProfile?.nickname || currentUserProfile?.username || currentUserProfile?.name || user.name || user.displayName || 'User',
        senderNickname: currentUserProfile?.nickname || currentUserProfile?.username || currentUserProfile?.name || user.name || user.displayName || 'User',
        senderAvatar: user.profileUrl || '',
        content,
        mediaType,
        mediaUrl,
        isViewOnce: Boolean(isViewOnce),
        viewedBy: [],
        timestamp: new Date().toISOString(),
        readBy: [user.uid],
        expiresAt,
        ...replyData,
        ...(fileMeta || {})
      };

      setReplyToMessage(null);

      // 1. Add message to messages subcollection
      const docRef = await addDoc(collection(db, "chats", selectedChat.id, "messages"), messageData);

      // 2. Increment unread count for everyone else in the chat members
      const incrementObj: Record<string, any> = {};
      selectedChat.members.forEach((mId: string) => {
        if (mId !== user.uid) {
          incrementObj[`unreadCount_${mId}`] = increment(1);
        }
      });

      // 3. Update lastMessage metadata in chat document
      await updateDoc(doc(db, "chats", selectedChat.id), {
        lastMessage: {
          content: content,
          mediaType: mediaType,
          isViewOnce: Boolean(isViewOnce),
          viewedBy: [],
          isViewed: false,
          timestamp: new Date().toISOString(),
          senderId: user.uid
        },
        lastMessageTimestamp: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...incrementObj
      });

      return docRef;
    } catch (e) {
      toast.error("Failed to send message");
    }
  };

  const handleSendTextMessage = () => {
    if (!newMessage.trim()) return;
    sendMessage(newMessage.trim());
    setNewMessage('');
    setShowEmojiPicker(false);
    setEmojiSearch('');
    setActiveEmojiTab('All');
  };

  // Forward message helper
  const handleForwardMessage = async (targetChatIds: string[]) => {
    if (!forwardMessage || targetChatIds.length === 0) return;

    try {
      let permanentMediaUrl = forwardMessage.mediaUrl || '';
      if (forwardMessage.mediaUrl && (forwardMessage.mediaUrl.startsWith('blob:') || forwardMessage.mediaUrl.startsWith('data:'))) {
        try {
          const res = await fetch(forwardMessage.mediaUrl);
          const blob = await res.blob();
          permanentMediaUrl = await uploadToCloudflare(blob);
        } catch (e) {
          console.error("Cloudflare forward upload error:", e);
        }
      }

      for (const targetChatId of targetChatIds) {
        const targetChat = chats.find(c => c.id === targetChatId);
        if (!targetChat) continue;

        const forwardData = {
          chatId: targetChatId,
          senderId: user.uid,
          senderName: currentUserProfile?.name || user.displayName || user.name || 'User',
          senderPhoto: currentUserProfile?.profileUrl || user.profileUrl || '',
          content: forwardMessage.content || (forwardMessage.mediaType === 'video' ? '🎥 Video' : '📷 Photo'),
          mediaType: forwardMessage.mediaType || 'text',
          mediaUrl: permanentMediaUrl,
          isViewOnce: forwardMessage.isViewOnce || false,
          timestamp: new Date().toISOString(),
          createdAt: serverTimestamp()
        };

        await addDoc(collection(db, "chats", targetChatId, "messages"), forwardData);

        const incrementObj: Record<string, any> = {};
        if (targetChat.members) {
          targetChat.members.forEach((mId: string) => {
            if (mId !== user.uid) {
              incrementObj[`unreadCount_${mId}`] = increment(1);
            }
          });
        }

        await updateDoc(doc(db, "chats", targetChatId), {
          lastMessage: forwardData.content,
          lastMessageTimestamp: forwardData.timestamp,
          ...incrementObj
        });
      }

      toast.success(`Sent to ${targetChatIds.length} chat${targetChatIds.length > 1 ? 's' : ''}`);
      setForwardMessage(null);
      setSelectedForwardChatIds([]);
    } catch (err) {
      console.error("Forward message error:", err);
      toast.error("Failed to send to chat");
    }
  };

  // Handle file uploads
  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>, mediaType: 'image' | 'video' | 'file') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAttachmentMenuOpen(false);

    if (mediaType === 'image' || mediaType === 'video') {
      const localUrl = URL.createObjectURL(file);
      setCapturedMedia({
        blob: file,
        url: localUrl,
        type: mediaType
      });
      setMediaCaption('');
      setVideoTrim({ start: 0, end: 100 });
      setMediaRotation(0);
      setShowCameraModal(true);
      return;
    }

    try {
      const url = await uploadToCloudflare(file);
      const fileMeta = { fileName: file.name, fileSize: formatBytes(file.size) };
      
      await sendMessage(
        file.name,
        'file',
        url,
        fileMeta
      );
    } catch (err) {
      console.error("Attachment upload failed:", err);
    }
  };

  // Voice Note Functions
  const startRecording = async () => {
    try {
      durationRef.current = 0;
      setIsRecordingPaused(false);
      const startTime = Date.now();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const durationSec = durationRef.current;
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        
        // 1. Generate local memory URL for instant display/playing
        const localUrl = URL.createObjectURL(audioBlob);

        try {
          // 2. Instantly post to Firestore with zero wait time
          const docRef = await sendMessage('Voice message', 'audio', localUrl, { duration: durationSec }, isVNViewOnceRef.current);
          
          if (docRef) {
            const chatId = selectedChat.id;
            // 3. Upload to Cloudflare asynchronously in the background
            uploadToCloudflare(audioBlob).then(async (permanentUrl) => {
              // 4. Update message document with permanent CDN URL once ready
              await updateDoc(doc(db, "chats", chatId, "messages", docRef.id), {
                mediaUrl: permanentUrl
              });
            }).catch((err) => {
              console.error("Background voice note upload failed:", err);
            });
          }
        } catch (err) {
          console.error("Failed to optimistic send voice note:", err);
        }

        stream.getTracks().forEach(track => track.stop());
        recordingStreamRef.current = null;
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
      setIsVNViewOnce(false);
      isVNViewOnceRef.current = false;
      setRecordingDuration(0);
    } catch (err) {
      toast.error("Could not access microphone.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      setIsRecordingPaused(false);
    }
  };

  const discardRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.onstop = null;
      mediaRecorder.stop();
      if (recordingStreamRef.current) {
        recordingStreamRef.current.getTracks().forEach(track => track.stop());
        recordingStreamRef.current = null;
      }
      setIsRecording(false);
      setIsRecordingPaused(false);
      setRecordingDuration(0);
      durationRef.current = 0;
      toast.success("Voice note discarded");
    }
  };

  const togglePauseRecording = () => {
    if (mediaRecorder && isRecording) {
      if (isRecordingPaused) {
        mediaRecorder.resume();
        setIsRecordingPaused(false);
      } else {
        mediaRecorder.pause();
        setIsRecordingPaused(true);
      }
    }
  };

  useEffect(() => {
    let interval: any;
    if (isRecording && !isRecordingPaused) {
      interval = setInterval(() => {
        setRecordingDuration(prev => {
          const next = prev + 1;
          durationRef.current = next;
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecording, isRecordingPaused]);



  // WhatsApp Mobile & Touch Interaction Handlers
  const toggleSelectMessage = (msg: any) => {
    setSelectedMessages(prev => {
      const exists = prev.some(m => m.id === msg.id);
      if (exists) {
        return prev.filter(m => m.id !== msg.id);
      } else {
        return [...prev, msg];
      }
    });
  };

  const handleTouchStartMessage = (e: React.TouchEvent, msg: any) => {
    touchStartPosRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now()
    };

    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    // Hold for ~600ms to trigger WhatsApp selection mode
    longPressTimerRef.current = setTimeout(() => {
      toggleSelectMessage(msg);
      if (navigator.vibrate) navigator.vibrate(50);
    }, 600);
  };

  const handleTouchMoveMessage = (e: React.TouchEvent, msg: any) => {
    if (!touchStartPosRef.current) return;
    const deltaX = Math.abs(e.touches[0].clientX - touchStartPosRef.current.x);
    const deltaY = Math.abs(e.touches[0].clientY - touchStartPosRef.current.y);

    if (deltaX > 10 || deltaY > 10) {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
    }
  };

  const handleTouchEndMessage = (e: React.TouchEvent, msg: any) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }

    if (touchStartPosRef.current) {
      const deltaX = e.changedTouches[0].clientX - touchStartPosRef.current.x;
      const deltaY = Math.abs(e.changedTouches[0].clientY - touchStartPosRef.current.y);
      
      // WhatsApp Swipe Right to Reply
      if (deltaX > 60 && deltaY < 40 && selectedMessages.length === 0) {
        setReplyToMessage(msg);
        if (navigator.vibrate) navigator.vibrate(30);
      }
    }
    touchStartPosRef.current = null;
  };

  const handleMessageClick = (msg: any) => {
    if (selectedMessages.length > 0) {
      toggleSelectMessage(msg);
    }
  };

  const handleMessageDoubleClick = (msg: any) => {
    if (msg.isDeleted) return;
    if (selectedMessages.length > 0) {
      toggleSelectMessage(msg);
      return;
    }
    setQuickReactionMessageId(prev => (prev === msg.id ? null : msg.id));
  };

  const handleToggleReaction = async (msg: any, emoji: string) => {
    if (!selectedChat || !msg || msg.isDeleted) return;
    setQuickReactionMessageId(null);

    // 1. Identify target message ID from msg or nested msg.message
    let targetMsgId = (msg.id && msg.id !== 'temp') ? msg.id : (msg.message?.id && msg.message?.id !== 'temp') ? msg.message.id : null;
    let targetMsg = messages.find(m => m.id === targetMsgId);

    // 2. If not found by direct ID, match by URL
    if (!targetMsg) {
      const msgUrl = msg.mediaUrl || msg.url;
      if (msgUrl) {
        targetMsg = messages.find(m => 
          m.mediaUrl && (m.mediaUrl === msgUrl || m.mediaUrl.includes(msgUrl) || msgUrl.includes(m.mediaUrl))
        );
      }
    }

    // 3. Fallback: find the most recent matching video/image or non-deleted message by sender
    if (!targetMsg) {
      targetMsg = messages.slice().reverse().find(m => !m.isDeleted && m.senderId === user.uid);
    }

    const finalId = (targetMsg?.id && targetMsg.id !== 'temp') ? targetMsg.id : targetMsgId;
    if (!finalId || finalId === 'temp') {
      toast.error("Could not locate message in database");
      return;
    }

    try {
      const currentReactions = { ...((targetMsg && targetMsg.reactions) || msg.reactions || {}) };
      const hasReaction = currentReactions[user.uid];
      if (hasReaction && (hasReaction === emoji || emoji === 'REMOVE')) {
        delete currentReactions[user.uid];
      } else {
        currentReactions[user.uid] = emoji;
      }

      await setDoc(doc(db, "chats", selectedChat.id, "messages", finalId), {
        reactions: currentReactions
      }, { merge: true });

      setSelectedMessages([]);
    } catch (err) {
      console.error("Error toggling reaction:", err);
      toast.error("Failed to update reaction");
    }
  };

  const handleEditVideoFromViewer = (mediaUrl: string, caption?: string) => {
    setCapturedMedia({
      blob: new Blob([], { type: 'video/mp4' }),
      url: mediaUrl,
      type: 'video'
    });
    setMediaCaption(caption || '');
    setVideoTrim({ start: 0, end: 100 });
    setMediaRotation(0);
    setShowCameraModal(true);
    setFullscreenMedia(null);
    setSelectedMessageForAction(null);
  };

  const handleDeleteMessageForEveryone = async (targetMsgs: any[] = selectedMessages) => {
    if (!selectedChat || targetMsgs.length === 0) return;
    setSelectedMessages([]);
    setShowDeletePrompt(false);

    try {
      await Promise.all(targetMsgs.map(async (msg) => {
        // Permanently purge document from Firestore database
        await deleteDoc(doc(db, "chats", selectedChat.id, "messages", msg.id));

        if (selectedChat.lastMessage?.timestamp === msg.timestamp || messages[messages.length - 1]?.id === msg.id) {
          const remainingMsgs = messages.filter(m => !targetMsgs.some(t => t.id === m.id));
          const newLastMsg = remainingMsgs[remainingMsgs.length - 1];
          await updateDoc(doc(db, "chats", selectedChat.id), {
            lastMessage: newLastMsg ? {
              content: newLastMsg.content || '',
              timestamp: newLastMsg.timestamp || new Date().toISOString(),
              senderId: newLastMsg.senderId,
              mediaType: newLastMsg.mediaType || 'text'
            } : {
              content: "No messages yet",
              timestamp: new Date().toISOString(),
              senderId: 'system'
            }
          });
        }
      }));
    } catch (err) {
      console.error("Delete for everyone error:", err);
    }
  };

  const handleDeleteMessageForMe = async (targetMsgs: any[] = selectedMessages) => {
    if (!selectedChat || targetMsgs.length === 0) return;
    setSelectedMessages([]);
    setShowDeletePrompt(false);

    try {
      await Promise.all(targetMsgs.map(async (msg) => {
        // Permanently purge document from Firestore database
        await deleteDoc(doc(db, "chats", selectedChat.id, "messages", msg.id));

        if (selectedChat.lastMessage?.timestamp === msg.timestamp || messages[messages.length - 1]?.id === msg.id) {
          const remainingMsgs = messages.filter(m => !targetMsgs.some(t => t.id === m.id));
          const newLastMsg = remainingMsgs[remainingMsgs.length - 1];
          await updateDoc(doc(db, "chats", selectedChat.id), {
            lastMessage: newLastMsg ? {
              content: newLastMsg.content || '',
              timestamp: newLastMsg.timestamp || new Date().toISOString(),
              senderId: newLastMsg.senderId,
              mediaType: newLastMsg.mediaType || 'text'
            } : {
              content: "No messages yet",
              timestamp: new Date().toISOString(),
              senderId: 'system'
            }
          });
        }
      }));
    } catch (err) {
      console.error("Delete for me error:", err);
    }
  };

  const handlePinMessage = async (msg: any) => {
    if (!selectedChat || !msg) return;
    try {
      await updateDoc(doc(db, "chats", selectedChat.id), {
        pinnedMessageId: msg.id
      });
      toast.success("Message pinned to chat top");
      setSelectedMessageForAction(null);
      setShowMoreActionsMenu(false);
    } catch (err) {
      console.error("Pin message error:", err);
      toast.error("Failed to pin message");
    }
  };

  const handleUnpinMessage = async () => {
    if (!selectedChat) return;
    try {
      await updateDoc(doc(db, "chats", selectedChat.id), {
        pinnedMessageId: deleteField()
      });
      toast.success("Message unpinned");
    } catch (err) {
      console.error("Unpin message error:", err);
    }
  };

  const handleScrollToMessage = (targetMsgId: string) => {
    if (!targetMsgId) return;
    const el = document.getElementById(`msg-${targetMsgId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('ring-2', 'ring-pink-500/80', 'bg-pink-500/20', 'transition-all', 'duration-500');
      setTimeout(() => {
        el.classList.remove('ring-2', 'ring-pink-500/80', 'bg-pink-500/20');
      }, 1500);
    } else {
      // Auto-expand limit to load older message into DOM
      setMessageLimit(prev => Math.max(prev + 50, 150));
      setTimeout(() => {
        const retryEl = document.getElementById(`msg-${targetMsgId}`);
        if (retryEl) {
          retryEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          retryEl.classList.add('ring-2', 'ring-pink-500/80', 'bg-pink-500/20', 'transition-all', 'duration-500');
          setTimeout(() => {
            retryEl.classList.remove('ring-2', 'ring-pink-500/80', 'bg-pink-500/20');
          }, 1500);
        } else {
          toast.info("Scrolled to message section");
        }
      }, 300);
    }
  };

  // Filter chats by tab and search query
  const filteredChats = chats.filter(chat => {
    const matchesSearch = chat.name?.toLowerCase().includes(searchText.toLowerCase());
    if (!matchesSearch) return false;

    if (activeTab === 'friends') return chat.type === 'private';
    if (activeTab === 'groups') return chat.type === 'group';
    if (activeTab === 'communities') return chat.type === 'community';
    return true; // "all"
  });

  const isUserAdmin = selectedChat?.admins?.includes(user.uid);
  const canPostMessage = selectedChat?.type !== 'community' || isUserAdmin;

  // Add members to existing Group/Community
  const handleAddMembersToChat = async (selectedIds: string[]) => {
    if (!selectedChat) return;

    // Check maximum limits
    if (selectedChat.type === 'group' && (selectedChat.members.length + selectedIds.length) > 5000) {
      toast.error("Groups cannot have more than 5,000 members.");
      return;
    }

    const updatedMembers = Array.from(new Set([...(selectedChat.members || []), ...selectedIds]));

    // Instantly update local UI state (0ms latency)
    setSelectedChat(prev => prev ? { ...prev, members: updatedMembers } : null);
    setChats(prev => prev.map(c => c.id === selectedChat.id ? { ...c, members: updatedMembers } : c));
    setShowAddMembersModal(false);

    // Persist to Firestore silently
    try {
      await updateDoc(doc(db, "chats", selectedChat.id), {
        members: arrayUnion(...selectedIds)
      });
    } catch (e) {
      console.error("Failed to add members:", e);
    }
  };

  return (
    <div className="h-full flex bg-[#0c0d0f] text-zinc-100 overflow-hidden relative font-sans">
      
      {/* LEFT PANEL: Chat threads / lists */}
      <div className={`w-full md:w-96 border-r border-white/5 flex flex-col shrink-0 transition-all duration-300 ${
        mobileView === 'chat' ? 'hidden md:flex' : 'flex'
      } bg-[#111317]/40 backdrop-blur-2xl`}>
        
        {/* Header */}
        <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/5 backdrop-blur-md relative z-50">
          <div className="flex items-center gap-3">
            <img 
              src={currentUserProfile?.profileUrl || user.profileUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`} 
              alt={currentUserProfile?.name || user.name} 
              className="w-10 h-10 rounded-full border border-pink-500/20 object-cover"
            />
            <div className="leading-tight min-w-0">
              <div className="flex items-center gap-1">
                <p className="font-bold text-sm text-zinc-100 truncate">
                  {currentUserProfile?.nickname || currentUserProfile?.username || currentUserProfile?.name || user.displayName || user.name || 'User'}
                </p>
                <VerifiedBadge user={currentUserProfile || user} />
              </div>
              <button 
                onClick={toggleActiveStatus}
                className="flex items-center gap-1.5 mt-0.5 text-[10px] uppercase font-black tracking-widest text-zinc-400 hover:text-white transition-colors"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isUserStatusVisible ? 'bg-green-500' : 'bg-zinc-600'}`} />
                {isUserStatusVisible ? 'Status: Visible' : 'Status: Hidden'}
              </button>
            </div>
          </div>
          
          <div className="flex gap-1.5 relative">
            <button 
              onClick={() => setShowNewChatModal(true)} 
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/5 text-zinc-300 hover:text-white transition-all active:scale-95 cursor-pointer"
              title="New Chat / Conversation"
            >
              <Plus className="w-4 h-4" />
            </button>

            {/* Outside Three-Dot Menu (beside Plus button) */}
            <div id="outside-three-dot-container" className="relative">
              <button 
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowOutsideThreeDotMenu(prev => !prev);
                }} 
                className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all active:scale-95 cursor-pointer ${
                  showOutsideThreeDotMenu 
                    ? 'bg-pink-600 border-pink-500 text-white shadow-lg shadow-pink-600/20' 
                    : 'bg-white/5 hover:bg-white/10 border-white/5 text-zinc-300 hover:text-white'
                }`}
                title="More Options"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {showOutsideThreeDotMenu && (
                <div 
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 top-10 w-52 bg-[#181b22] border border-white/10 rounded-2xl p-1.5 shadow-2xl z-[100000] animate-in fade-in zoom-in-95 duration-150 space-y-0.5 text-xs"
                >
                    {/* 1. Chat Themes */}
                    <button
                      onClick={() => {
                        setShowThemeModal(true);
                        setShowOutsideThreeDotMenu(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                    >
                      <Palette className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Chat Themes</span>
                    </button>

                    {/* 2. Settings */}
                    <button
                      onClick={() => {
                        setShowSettingsModal(true);
                        setShowOutsideThreeDotMenu(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                    >
                      <Settings className="w-4 h-4 text-pink-400 shrink-0" />
                      <span>Settings</span>
                    </button>

                    {/* 3. New Group */}
                    <button
                      onClick={() => {
                        setShowCreateModal('group');
                        setShowOutsideThreeDotMenu(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                    >
                      <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>New Group</span>
                    </button>

                    {/* 4. New Community */}
                    <button
                      onClick={() => {
                        setShowCreateModal('community');
                        setShowOutsideThreeDotMenu(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                    >
                      <Users className="w-4 h-4 text-purple-400 shrink-0" />
                      <span>New Community</span>
                    </button>

                    {/* 5. Report Bug */}
                    <button
                      onClick={() => {
                        setShowOutsideThreeDotMenu(false);
                        setShowReportBugModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                    >
                      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Report Bug</span>
                    </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-white/5">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 pointer-events-none" />
            <input 
              type="text" 
              placeholder="Search chat or friends..." 
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full bg-white/5 border border-white/5 focus:border-pink-500/30 focus:outline-none rounded-xl pl-9 pr-4 py-2 text-sm text-zinc-200 placeholder-zinc-500 backdrop-blur-sm transition-all"
            />
          </div>
        </div>

        {/* WhatsApp Horizontal Status Story Bar */}
        <div className="p-3 border-b border-white/5 bg-white/[0.02]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Status Updates (24h)</span>
            <button 
              onClick={() => setShowCreateStatusModal(true)} 
              className="text-[10px] font-bold text-pink-400 hover:text-pink-300 flex items-center gap-1 uppercase tracking-wider cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add
            </button>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-1">
            {/* My Status Bubble */}
            <div 
              onClick={() => {
                if (myStatusStack && myStatusStack.items.length > 0) {
                  setActiveViewerStack(myStatusStack);
                  setActiveStatusIndex(0);
                } else {
                  setShowCreateStatusModal(true);
                }
              }}
              className="flex flex-col items-center gap-1 cursor-pointer shrink-0 group"
            >
              <div className="relative">
                <div className={`w-12 h-12 rounded-full transition-all ${
                  myStatusStack && myStatusStack.items.length > 0
                    ? (myStatusStack.hasUnviewed
                        ? 'bg-gradient-to-tr from-pink-500 to-rose-500 p-0.5 shadow-md shadow-pink-500/20'
                        : 'bg-zinc-600 p-0.5')
                    : 'p-0'
                }`}>
                  <img 
                    src={currentUserProfile?.profileUrl || user.profileUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`} 
                    alt="My Status" 
                    className="w-full h-full rounded-full object-cover bg-zinc-900"
                  />
                </div>
                {(!myStatusStack || myStatusStack.items.length === 0) && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-pink-600 border border-[#111317] flex items-center justify-center text-white">
                    <Plus className="w-3 h-3 stroke-[3]" />
                  </div>
                )}
              </div>
              <span className="text-[10px] font-bold text-zinc-300 group-hover:text-white truncate max-w-[56px]">
                {myStatusStack && myStatusStack.items.length > 0 ? 'My Status' : 'Add Status'}
              </span>
            </div>

            {/* Contact Status Bubbles */}
            {otherStatusStacks.map(stack => (
              <div 
                key={stack.userId}
                onClick={() => {
                  setActiveViewerStack(stack);
                  setActiveStatusIndex(0);
                }}
                className="flex flex-col items-center gap-1 cursor-pointer shrink-0 group"
              >
                <div className={`w-12 h-12 rounded-full p-0.5 transition-all ${
                  stack.hasUnviewed
                    ? 'bg-gradient-to-tr from-pink-500 to-rose-500 shadow-lg shadow-pink-500/20 animate-pulse'
                    : 'bg-zinc-600'
                }`}>
                  <img 
                    src={stack.userAvatar} 
                    alt={stack.userName} 
                    className="w-full h-full rounded-full object-cover bg-zinc-900"
                  />
                </div>
                <span className="text-[10px] font-medium text-zinc-400 group-hover:text-zinc-200 truncate max-w-[56px]">
                  {stack.userNickname || stack.userName.split(' ')[0]}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex px-3 py-2 gap-1 border-b border-white/5 overflow-x-auto select-none no-scrollbar">
          {(['all', 'friends', 'groups', 'communities', 'status'] as const).map(tab => (
            <button 
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 rounded-lg text-[10px] uppercase font-black tracking-wider transition-all border shrink-0 ${
                activeTab === tab 
                  ? 'bg-pink-600/10 border-pink-500/20 text-pink-500' 
                  : 'bg-white/5 border-white/5 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Thread List / Dedicated Status View */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/5 no-scrollbar">
          {activeTab === 'status' ? (
            <div className="p-4 space-y-6 flex-1 overflow-y-auto no-scrollbar">
              {/* My Status Section */}
              <div className="space-y-3">
                <h3 className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">My Status</h3>
                
                <div className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all">
                  <div 
                    onClick={() => {
                      if (myStatusStack && myStatusStack.items.length > 0) {
                        setActiveViewerStack(myStatusStack);
                        setActiveStatusIndex(0);
                      } else {
                        setShowCreateStatusModal(true);
                      }
                    }}
                    className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
                  >
                    <div className="relative">
                      <div className={`w-12 h-12 rounded-full transition-all ${
                        myStatusStack && myStatusStack.items.length > 0
                          ? (myStatusStack.hasUnviewed
                              ? 'bg-gradient-to-tr from-pink-500 to-rose-500 p-0.5 shadow-md shadow-pink-500/20'
                              : 'bg-zinc-600 p-0.5')
                          : 'p-0'
                      }`}>
                        <img 
                          src={currentUserProfile?.profileUrl || user.profileUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`} 
                          className="w-full h-full rounded-full object-cover bg-zinc-900"
                        />
                      </div>
                      {(!myStatusStack || myStatusStack.items.length === 0) && (
                        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-pink-600 border border-[#111317] flex items-center justify-center text-white">
                          <Plus className="w-3 h-3 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-sm text-zinc-100 truncate">My Status</p>
                      <p className="text-xs text-zinc-400 truncate">
                        {myStatusStack && myStatusStack.items.length > 0
                          ? `${myStatusStack.items.length} active update${myStatusStack.items.length > 1 ? 's' : ''} • Disappears in 24h`
                          : 'Tap to add status update'}
                      </p>
                    </div>
                  </div>

                  {/* Quick Creation Buttons */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        setStatusCreateType('text');
                        setShowCreateStatusModal(true);
                      }}
                      className="p-2 rounded-xl bg-white/5 hover:bg-pink-600 hover:text-white border border-white/5 text-zinc-300 transition-all active:scale-95"
                      title="Text Status"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        setStatusCreateType('image');
                        setShowCreateStatusModal(true);
                      }}
                      className="p-2 rounded-xl bg-white/5 hover:bg-pink-600 hover:text-white border border-white/5 text-zinc-300 transition-all active:scale-95"
                      title="Photo / Video Status"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Recent Updates (Unviewed) */}
              <div className="space-y-3">
                <h3 className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">
                  Recent Updates ({otherStatusStacks.filter(s => s.hasUnviewed).length})
                </h3>

                {otherStatusStacks.filter(s => s.hasUnviewed).length === 0 ? (
                  <p className="text-xs text-zinc-500 italic pl-1">No unviewed status updates</p>
                ) : (
                  <div className="space-y-2">
                    {otherStatusStacks.filter(s => s.hasUnviewed).map(stack => (
                      <div
                        key={stack.userId}
                        onClick={() => {
                          setActiveViewerStack(stack);
                          setActiveStatusIndex(0);
                        }}
                        className="flex items-center gap-3 p-3 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all cursor-pointer"
                      >
                        <div className="w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-pink-500 to-rose-500 shadow-md shadow-pink-500/20">
                          <img src={stack.userAvatar} className="w-full h-full rounded-full object-cover bg-zinc-900" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-sm text-zinc-100 truncate">
                            {stack.userNickname || stack.userName}
                          </p>
                          <p className="text-xs text-zinc-400">
                            {formatRelativeTime(stack.latestTime)}
                          </p>
                        </div>
                        <div className="w-2.5 h-2.5 rounded-full bg-pink-500 animate-pulse" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Viewed Updates */}
              {otherStatusStacks.filter(s => !s.hasUnviewed).length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-[10px] font-black uppercase text-zinc-400 tracking-wider">Viewed Updates</h3>
                  <div className="space-y-2 opacity-75 hover:opacity-100 transition-opacity">
                    {otherStatusStacks.filter(s => !s.hasUnviewed).map(stack => (
                      <div
                        key={stack.userId}
                        onClick={() => {
                          setActiveViewerStack(stack);
                          setActiveStatusIndex(0);
                        }}
                        className="flex items-center gap-3 p-3 bg-white/5 border border-white/5 rounded-2xl hover:bg-white/10 transition-all cursor-pointer"
                      >
                        <div className="w-12 h-12 rounded-full p-0.5 bg-zinc-600">
                          <img src={stack.userAvatar} className="w-full h-full rounded-full object-cover bg-zinc-900" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-sm text-zinc-200 truncate">
                            {stack.userNickname || stack.userName}
                          </p>
                          <p className="text-xs text-zinc-400">
                            {formatRelativeTime(stack.latestTime)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : loadingChats ? (
            <div className="p-3 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-3 p-2 rounded-xl animate-pulse">
                  <div className="w-11 h-11 bg-white/5 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-white/10 rounded w-1/3" />
                    <div className="h-2.5 bg-white/5 rounded w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="text-center py-16 px-4">
              <MessageCircle className="w-10 h-10 text-zinc-600 mx-auto mb-2 opacity-50" />
              <p className="text-xs text-zinc-500">No conversations found</p>
              <button 
                onClick={() => setShowNewChatModal(true)} 
                className="mt-4 text-xs font-bold text-pink-500 hover:text-pink-400 uppercase tracking-widest"
              >
                Start a New Chat
              </button>
            </div>
          ) : (
            filteredChats.map(chat => {
              const isActive = selectedChat?.id === chat.id;
              const docUnread = chat[`unreadCount_${user.uid}`] ?? chat.unreadCount;
              const unreadCount = typeof docUnread === 'number' && docUnread > 0 ? docUnread : 0;
              const online = chat.type === 'private' && isOnlineVisible(chat.otherUser);

              return (
                <button
                  key={chat.id}
                  onClick={() => {
                    setSelectedChat(chat);
                    setMobileView('chat');
                  }}
                  className={`w-full p-4 flex items-center gap-3 transition-all relative border-l-2 ${
                    isActive 
                      ? 'bg-white/5 border-pink-500' 
                      : 'hover:bg-white/5 border-transparent'
                  }`}
                >
                  {/* Avatar */}
                  <div className="relative shrink-0">
                    {chat.type === 'private' ? (
                      <img 
                        src={chat.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${chat.id}`}
                        alt={chat.name}
                        className="w-11 h-11 rounded-full object-cover border border-white/5"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (chat.otherUser?.id) onUserClick(chat.otherUser.id);
                        }}
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-zinc-700 to-zinc-800 border border-white/5 flex items-center justify-center overflow-hidden">
                        {chat.avatar ? (
                          <img src={chat.avatar} alt={chat.name} className="w-full h-full object-cover" />
                        ) : (
                          <Users className="w-5 h-5 text-zinc-400" />
                        )}
                      </div>
                    )}
                    {/* Online status indicator */}
                    {online && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#121318]" />
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 text-left min-w-0">
                    {(() => {
                      const rawLastMsg = chat.lastMessage;
                      const lastMsgContent = typeof rawLastMsg === 'string' ? rawLastMsg : (rawLastMsg?.content || chat.lastMessageText || '');
                      const lastMsgTime = typeof rawLastMsg === 'object' && rawLastMsg?.timestamp ? rawLastMsg.timestamp : (chat.lastMessageTimestamp || chat.createdAt || '');

                      return (
                        <>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1 min-w-0">
                              <p className="text-zinc-200 font-bold text-sm truncate">
                                {chat.type === 'private' && chat.otherUser 
                                  ? (chat.otherUser.nickname || chat.otherUser.username || chat.otherUser.name || chat.name)
                                  : chat.name}
                              </p>
                              {chat.type === 'private' && chat.otherUser && (
                                <VerifiedBadge user={chat.otherUser} />
                              )}
                              {chat.type === 'community' && (
                                <span className="text-[8px] bg-indigo-500/20 text-indigo-400 px-1 py-0.5 rounded font-black uppercase tracking-wider scale-90">COMMUNITY</span>
                              )}
                              {chat.type === 'group' && (
                                <span className="text-[8px] bg-zinc-500/20 text-zinc-400 px-1 py-0.5 rounded font-black uppercase tracking-wider scale-90">GROUP</span>
                              )}
                            </div>
                            <span className="text-[9px] text-zinc-500 font-medium">
                              {lastMsgTime ? (
                                formatWhatsAppDateHeader(lastMsgTime) === 'Today'
                                  ? new Date(lastMsgTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
                                  : formatWhatsAppDateHeader(lastMsgTime)
                              ) : ''}
                            </span>
                          </div>

                          <div className="flex items-center justify-between mt-1">
                            <div className="text-xs flex items-center gap-1.5 min-w-0 pr-4">
                              {(() => {
                                const isDeletedMsg = lastMsgContent === 'This message was deleted' || lastMsgContent === 'You deleted this message' || (typeof rawLastMsg === 'object' && rawLastMsg?.isDeleted);
                                const isVideoMsg = lastMsgContent === 'Sent a video' || lastMsgContent.startsWith('📹') || (typeof rawLastMsg === 'object' && rawLastMsg?.mediaType === 'video');
                                const isImageMsg = lastMsgContent === 'Sent a photo' || lastMsgContent === 'Sent a image' || lastMsgContent.startsWith('📷') || (typeof rawLastMsg === 'object' && rawLastMsg?.mediaType === 'image');
                                const isAudioMsg = isAudioMessage(lastMsgContent) || (typeof rawLastMsg === 'object' && rawLastMsg?.mediaType === 'audio');
                                const isFileMsg = typeof rawLastMsg === 'object' && rawLastMsg?.mediaType === 'file';

                                const senderPrefix = (typeof rawLastMsg === 'object' && rawLastMsg?.senderId === user.uid) ? 'You: ' : '';
                                const textStyle = unreadCount > 0 ? 'text-pink-500 font-bold' : 'text-zinc-400';

                                if (typeof rawLastMsg === 'object' && rawLastMsg?.isViewOnce) {
                                  const isViewed = Boolean(
                                    rawLastMsg?.isViewed ||
                                    rawLastMsg?.viewedBy?.includes(user.uid) || 
                                    (rawLastMsg?.senderId === user.uid && rawLastMsg?.viewedBy && rawLastMsg.viewedBy.length > 0)
                                  );
                                  const mediaType = rawLastMsg?.mediaType;
                                  const label = isViewed 
                                    ? 'Opened' 
                                    : mediaType === 'image' 
                                      ? 'Photo' 
                                      : mediaType === 'video' 
                                        ? 'Video' 
                                        : mediaType === 'audio' 
                                          ? 'Voice message' 
                                          : 'Photo';

                                  return (
                                    <div className={`flex items-center gap-1.5 min-w-0 ${isViewed ? 'text-zinc-500 font-normal' : textStyle}`}>
                                      {senderPrefix && <span className="shrink-0 text-zinc-500 font-normal">{senderPrefix}</span>}
                                      <ViewOnceIcon className={`w-3.5 h-3.5 shrink-0 ${isViewed ? 'text-zinc-500 opacity-70' : 'text-pink-400'}`} active={!isViewed} />
                                      <span className={`truncate ${isViewed ? 'italic text-zinc-500 font-normal' : ''}`}>{label}</span>
                                    </div>
                                  );
                                }

                                if (typeof rawLastMsg === 'string' && rawLastMsg.includes('View once')) {
                                  const isVideo = rawLastMsg.includes('video');
                                  const isAudio = rawLastMsg.includes('voice') || rawLastMsg.includes('audio');
                                  const label = isVideo ? 'Video' : isAudio ? 'Voice message' : 'Photo';

                                  return (
                                    <div className={`flex items-center gap-1.5 min-w-0 ${textStyle}`}>
                                      <ViewOnceIcon className="w-3.5 h-3.5 shrink-0 text-pink-400" active={true} />
                                      <span className="truncate">{label}</span>
                                    </div>
                                  );
                                }

                                if (isDeletedMsg) {
                                  return (
                                    <div className="flex items-center gap-1 text-zinc-500 italic text-xs min-w-0">
                                      <Ban className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                                      <span className="truncate">
                                        {lastMsgContent === 'You deleted this message' ? 'You deleted this message' : 'This message was deleted'}
                                      </span>
                                    </div>
                                  );
                                }

                                if (isImageMsg) {
                                  const customCaption = (lastMsgContent && lastMsgContent !== 'Sent a photo' && lastMsgContent !== 'Sent a image') ? lastMsgContent : '';
                                  return (
                                    <div className={`flex items-center gap-1.5 min-w-0 ${textStyle}`}>
                                      {senderPrefix && <span className="shrink-0 text-zinc-500 font-normal">{senderPrefix}</span>}
                                      <ImageIcon className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                                      <span className="truncate">{customCaption || 'Photo'}</span>
                                    </div>
                                  );
                                }

                                if (isVideoMsg) {
                                  const customCaption = (lastMsgContent && lastMsgContent !== 'Sent a video') ? lastMsgContent : '';
                                  return (
                                    <div className={`flex items-center gap-1.5 min-w-0 ${textStyle}`}>
                                      {senderPrefix && <span className="shrink-0 text-zinc-500 font-normal">{senderPrefix}</span>}
                                      <VideoIcon className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                                      <span className="truncate">{customCaption || 'Video'}</span>
                                    </div>
                                  );
                                }

                                if (isAudioMsg) {
                                  return (
                                    <div className={`flex items-center gap-1.5 min-w-0 ${textStyle}`}>
                                      {senderPrefix && <span className="shrink-0 text-zinc-500 font-normal">{senderPrefix}</span>}
                                      <Mic className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                                      <span className="truncate">Voice message</span>
                                    </div>
                                  );
                                }

                                if (isFileMsg) {
                                  return (
                                    <div className={`flex items-center gap-1.5 min-w-0 ${textStyle}`}>
                                      {senderPrefix && <span className="shrink-0 text-zinc-500 font-normal">{senderPrefix}</span>}
                                      <FileIcon className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                                      <span className="truncate">{lastMsgContent || 'Document'}</span>
                                    </div>
                                  );
                                }

                                return (
                                  <div className={`min-w-0 flex items-center gap-1 ${textStyle}`}>
                                    {senderPrefix && <span className="shrink-0 text-zinc-500 font-normal">{senderPrefix}</span>}
                                    <span className="truncate">{lastMsgContent || 'No messages yet'}</span>
                                  </div>
                                );
                              })()}
                            </div>

                            {/* Unread count badge */}
                            {unreadCount > 0 && (
                              <span className="h-5 min-w-5 px-1.5 flex items-center justify-center bg-pink-600 text-white text-[9px] font-black rounded-full shadow-lg shadow-pink-600/30">
                                {unreadCount > 99 ? '99+' : unreadCount}
                              </span>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT PANEL: Chat messages & controls */}
      <div className={`flex-1 flex flex-col transition-all duration-300 relative ${
        mobileView === 'list' ? 'hidden md:flex' : 'flex'
      } bg-[#0e1014]`}>
        
        {selectedChat ? (
          <>
            {/* WhatsApp Floating Scroll to Bottom Arrow Button - Root Chat Panel Overlay (z-[100]) */}
            {showScrollBottomBtn && (
              <button
                type="button"
                onClick={scrollToBottomSmooth}
                className="absolute bottom-24 right-6 z-[100] w-10 h-10 rounded-full bg-[#1c1f26]/95 backdrop-blur-2xl border border-white/20 text-zinc-200 hover:text-white hover:bg-[#252a34] shadow-2xl flex items-center justify-center transition-all duration-200 active:scale-95 animate-in fade-in slide-in-from-bottom-2 cursor-pointer"
                title="Scroll to bottom"
              >
                <ChevronDown className="w-5 h-5 text-zinc-200" />
              </button>
            )}
            {/* Header / WhatsApp Selection Action Header */}
            {selectedMessages.length > 0 ? (
              <div className="p-3 border-b border-white/10 bg-[#16191f] backdrop-blur-xl flex items-center justify-between relative z-20 animate-in fade-in duration-150">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setSelectedMessages([])} 
                    className="p-2 rounded-full hover:bg-white/10 text-white transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <span className="text-sm font-bold text-white">{selectedMessages.length} selected</span>
                </div>

                {/* WhatsApp Header Action Buttons */}
                <div className="flex items-center gap-1 sm:gap-2">
                  {(() => {
                    const hasAnyDeleted = selectedMessages.some(m => m.isDeleted);
                    const isSingleNonDeleted = selectedMessages.length === 1 && !selectedMessages[0].isDeleted;
                    return (
                      <>
                        {!hasAnyDeleted && isSingleNonDeleted && (
                          <button
                            onClick={() => {
                              setReplyToMessage(selectedMessages[0]);
                              setSelectedMessages([]);
                            }}
                            className="p-2 rounded-full hover:bg-white/10 text-zinc-200 hover:text-white transition-colors"
                            title="Reply"
                          >
                            <Reply className="w-4.5 h-4.5" />
                          </button>
                        )}

                        {!hasAnyDeleted && (
                          <button
                            onClick={() => {
                              setForwardMessage(selectedMessages[0]);
                              setSelectedMessages([]);
                            }}
                            className="p-2 rounded-full hover:bg-white/10 text-zinc-200 hover:text-white transition-colors"
                            title="Forward"
                          >
                            <Forward className="w-4.5 h-4.5" />
                          </button>
                        )}

                        {!hasAnyDeleted && (
                          <button
                            onClick={() => {
                              const textToCopy = selectedMessages.map(m => m.content).filter(Boolean).join('\n');
                              if (textToCopy) {
                                navigator.clipboard.writeText(textToCopy);
                                toast.success(`Copied ${selectedMessages.length} message${selectedMessages.length > 1 ? 's' : ''}`);
                              }
                              setSelectedMessages([]);
                            }}
                            className="p-2 rounded-full hover:bg-white/10 text-zinc-200 hover:text-white transition-colors"
                            title="Copy"
                          >
                            <Copy className="w-4.5 h-4.5" />
                          </button>
                        )}

                        {isSingleNonDeleted && selectedMessages[0].senderId === user.uid && (
                          <button
                            onClick={() => setShowMessageInfoModal(true)}
                            className="p-2 rounded-full hover:bg-white/10 text-zinc-200 hover:text-white transition-colors"
                            title="Message Info"
                          >
                            <Info className="w-4.5 h-4.5" />
                          </button>
                        )}

                        <button
                          onClick={() => setShowDeletePrompt(true)}
                          className="p-2 rounded-full hover:bg-red-500/20 text-red-400 hover:text-red-300 transition-colors"
                          title="Delete Message"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>

                        <div className="relative">
                          <button
                            onClick={() => setShowMoreActionsMenu(!showMoreActionsMenu)}
                            className="p-2 rounded-full hover:bg-white/10 text-zinc-200 hover:text-white transition-colors"
                            title="More"
                          >
                            <MoreVertical className="w-4.5 h-4.5" />
                          </button>

                          {showMoreActionsMenu && (
                            <div className="absolute right-0 top-10 w-44 bg-[#1e222a] border border-white/10 rounded-2xl p-1.5 shadow-2xl z-50 flex flex-col gap-1">
                              {isSingleNonDeleted && (
                                <button
                                  onClick={() => {
                                    handlePinMessage(selectedMessages[0]);
                                    setShowMoreActionsMenu(false);
                                  }}
                                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors"
                                >
                                  <Pin className="w-3.5 h-3.5 text-pink-400" />
                                  <span>Pin Message</span>
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  toast.success("Message reported to moderators");
                                  setShowMoreActionsMenu(false);
                                  setSelectedMessages([]);
                                }}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-red-400 hover:bg-red-500/10 text-left transition-colors"
                              >
                                <ShieldAlert className="w-3.5 h-3.5" />
                                <span>Report</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            ) : (
              <div className="p-4 border-b border-white/5 bg-[#111317]/50 backdrop-blur-md flex items-center justify-between relative z-10">
              <div className="flex items-center gap-3 min-w-0">
                {/* Back button for mobile */}
                <button 
                  onClick={() => {
                    setSelectedChat(null);
                    setMobileView('list');
                  }} 
                  className="p-1 rounded-lg bg-white/5 hover:bg-white/10 md:hidden border border-white/5 text-zinc-400 hover:text-white"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                
                {/* Avatar */}
                <div 
                  className="relative shrink-0 cursor-pointer"
                  onClick={() => {
                    if (selectedChat.type === 'private' && selectedChat.otherUser?.id) {
                      onUserClick(selectedChat.otherUser.id);
                    } else {
                      setShowInfoDrawer(true);
                    }
                  }}
                >
                  {selectedChat.type === 'private' ? (
                    <img 
                      src={selectedChat.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${selectedChat.id}`} 
                      alt={selectedChat.name}
                      className="w-10 h-10 rounded-full object-cover border border-white/5"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-zinc-700 to-zinc-800 border border-white/5 flex items-center justify-center overflow-hidden">
                      {selectedChat.avatar ? (
                        <img src={selectedChat.avatar} alt={selectedChat.name} className="w-full h-full object-cover" />
                      ) : (
                        <Users className="w-4 h-4 text-zinc-400" />
                      )}
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="leading-tight min-w-0">
                  <div className="flex items-center gap-1.5 cursor-pointer" onClick={() => setShowInfoDrawer(true)}>
                    <p className="text-zinc-100 font-bold text-sm truncate hover:text-pink-500 transition-colors">
                      {selectedChat.type === 'private' && selectedChat.otherUser 
                        ? (selectedChat.otherUser.nickname || selectedChat.otherUser.username || selectedChat.otherUser.name || selectedChat.name)
                        : selectedChat.name}
                    </p>
                    {selectedChat.type === 'private' && selectedChat.otherUser && (
                      <VerifiedBadge user={selectedChat.otherUser} />
                    )}
                  </div>
                  
                  <p className="text-[10px] text-zinc-500 font-medium h-3.5">
                    {getStatusText(selectedChat)}
                  </p>
                </div>
              </div>
              
              <div className="flex gap-2">
                <button 
                  type="button"
                  onClick={() => {
                    const next = !showInChatSearch;
                    setShowInChatSearch(next);
                    if (!next) {
                      setInChatSearchQuery('');
                      setInChatSearchResults([]);
                      setInChatSearchIndex(0);
                    }
                  }} 
                  className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all active:scale-95 ${
                    showInChatSearch 
                      ? 'bg-pink-600 border-pink-500 text-white shadow-lg shadow-pink-600/20' 
                      : 'bg-white/5 hover:bg-white/10 border-white/5 text-zinc-400 hover:text-white'
                  }`}
                  title="Search in chat"
                >
                  <Search className="w-4 h-4" />
                </button>

                {/* WhatsApp Three-Dot Menu */}
                <div className="relative">
                  <button 
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowHeaderThreeDotMenu(prev => !prev);
                      setShowMoreSubmenu(false);
                    }} 
                    className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all active:scale-95 ${
                      showHeaderThreeDotMenu 
                        ? 'bg-pink-600 border-pink-500 text-white shadow-lg shadow-pink-600/20' 
                        : 'bg-white/5 hover:bg-white/10 border-white/5 text-zinc-400 hover:text-white'
                    }`}
                    title="Menu"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {showHeaderThreeDotMenu && (
                    <div 
                      onClick={(e) => e.stopPropagation()}
                      className="absolute right-0 top-10 w-52 bg-[#181b22] border border-white/10 rounded-2xl p-1.5 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 space-y-0.5 text-xs"
                    >
                      {selectedChat.type === 'private' ? (
                        <>
                          <button
                            onClick={() => {
                              setShowInfoDrawer(true);
                              setShowHeaderThreeDotMenu(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                          >
                            <Users className="w-4 h-4 text-pink-400 shrink-0" />
                            <span>View Profile</span>
                          </button>

                          <button
                            onClick={() => {
                              setShowMediaGalleryModal(true);
                              setShowHeaderThreeDotMenu(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                          >
                            <ImageIcon className="w-4 h-4 text-purple-400 shrink-0" />
                            <span>Medias, Links & Docs</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowThemeModal(true);
                              setShowHeaderThreeDotMenu(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                          >
                            <Palette className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>Chat Theme & Wallpaper</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowDisappearingMessagesModal(true);
                              setShowHeaderThreeDotMenu(false);
                              setShowMoreSubmenu(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                          >
                            <RotateCcw className="w-4 h-4 text-yellow-400 shrink-0" />
                            <span>Disappearing Messages</span>
                          </button>

                          <button
                            onClick={() => {
                              toast.success("Report sent to moderators");
                              setShowHeaderThreeDotMenu(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                          >
                            <ShieldAlert className="w-4 h-4 text-orange-400 shrink-0" />
                            <span>Report</span>
                          </button>

                          <button
                            onClick={() => {
                              setShowInfoDrawer(true);
                              setShowHeaderThreeDotMenu(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                          >
                            <Info className="w-4 h-4 text-blue-400 shrink-0" />
                            <span>Info</span>
                          </button>

                          {/* Submenu "More" */}
                          <div className="relative">
                            <button
                              onClick={() => setShowMoreSubmenu(prev => !prev)}
                              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                            >
                              <div className="flex items-center gap-2.5">
                                <MoreVertical className="w-4 h-4 text-zinc-400 shrink-0" />
                                <span>More</span>
                              </div>
                              <span className="text-zinc-500 font-bold text-xs">›</span>
                            </button>

                            {showMoreSubmenu && (
                              <div className="absolute right-0 top-10 sm:right-full sm:top-0 sm:mr-2 w-48 bg-[#1e222a] border border-white/10 rounded-2xl p-1.5 shadow-2xl z-50 space-y-0.5 animate-in fade-in zoom-in-95">
                                <button
                                  onClick={() => {
                                    toast.success("Chat theme settings opened");
                                    setShowHeaderThreeDotMenu(false);
                                  }}
                                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                                >
                                  <Smile className="w-4 h-4 text-pink-400 shrink-0" />
                                  <span>Chat Theme</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (isOtherUserBlocked) {
                                      setShowUnblockUserPrompt(true);
                                    } else {
                                      setShowBlockUserPrompt(true);
                                    }
                                    setShowHeaderThreeDotMenu(false);
                                    setShowMoreSubmenu(false);
                                  }}
                                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left transition-colors font-medium ${
                                    isOtherUserBlocked ? 'text-zinc-200 hover:bg-white/10' : 'text-red-400 hover:bg-red-500/10'
                                  }`}
                                >
                                  <Ban className="w-4 h-4 shrink-0" />
                                  <span>{isOtherUserBlocked ? 'Unblock' : 'Block'}</span>
                                </button>

                                <button
                                  onClick={() => {
                                    setShowClearChatPrompt(true);
                                    setShowHeaderThreeDotMenu(false);
                                  }}
                                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-red-400 hover:bg-red-500/10 text-left transition-colors font-medium"
                                >
                                  <Trash2 className="w-4 h-4 shrink-0" />
                                  <span>Clear Chat</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </>
                      ) : (
                        /* Group / Community Three-Dot Options */
                        <>
                          <button
                            onClick={() => {
                              setShowInfoDrawer(true);
                              setShowHeaderThreeDotMenu(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                          >
                            <Users className="w-4 h-4 text-pink-400 shrink-0" />
                            <span>{selectedChat.type === 'group' ? 'Group Info' : 'Community Info'}</span>
                          </button>

                          <button
                            onClick={() => {
                              setShowMediaGalleryModal(true);
                              setShowHeaderThreeDotMenu(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                          >
                            <ImageIcon className="w-4 h-4 text-purple-400 shrink-0" />
                            <span>Group Media</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowThemeModal(true);
                              setShowHeaderThreeDotMenu(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                          >
                            <Palette className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>Chat Theme & Wallpaper</span>
                          </button>

                          {(isUserAdmin || selectedChat.allowMembersToAddOthers) && (
                            <button
                              onClick={() => {
                                setShowAddMembersModal(true);
                                setShowHeaderThreeDotMenu(false);
                              }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                            >
                              <UserPlus className="w-4 h-4 text-emerald-400 shrink-0" />
                              <span>Add Members</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowDisappearingMessagesModal(true);
                              setShowHeaderThreeDotMenu(false);
                              setShowMoreSubmenu(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                          >
                            <RotateCcw className="w-4 h-4 text-yellow-400 shrink-0" />
                            <span>Disappearing Messages</span>
                          </button>

                          <button
                            onClick={() => {
                              toast.success("Chat theme settings opened");
                              setShowHeaderThreeDotMenu(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                          >
                            <Smile className="w-4 h-4 text-pink-400 shrink-0" />
                            <span>Chat Theme</span>
                          </button>

                          {/* Submenu "More" */}
                          <div className="relative">
                            <button
                              onClick={() => setShowMoreSubmenu(prev => !prev)}
                              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/10 hover:text-white text-left transition-colors font-medium"
                            >
                              <div className="flex items-center gap-2.5">
                                <MoreVertical className="w-4 h-4 text-zinc-400 shrink-0" />
                                <span>More</span>
                              </div>
                              <span className="text-zinc-500 font-bold text-xs">›</span>
                            </button>

                            {showMoreSubmenu && (
                              <div className="absolute right-0 top-10 sm:right-full sm:top-0 sm:mr-2 w-48 bg-[#1e222a] border border-white/10 rounded-2xl p-1.5 shadow-2xl z-50 space-y-0.5 animate-in fade-in zoom-in-95">
                                <button
                                  onClick={() => {
                                    setShowClearChatPrompt(true);
                                    setShowHeaderThreeDotMenu(false);
                                  }}
                                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-red-400 hover:bg-red-500/10 text-left transition-colors font-medium"
                                >
                                  <Trash2 className="w-4 h-4 shrink-0" />
                                  <span>Clear Chat</span>
                                </button>

                                <button
                                  onClick={() => {
                                    toast.success("Reported group to moderators");
                                    setShowHeaderThreeDotMenu(false);
                                  }}
                                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-orange-400 hover:bg-orange-500/10 text-left transition-colors font-medium"
                                >
                                  <ShieldAlert className="w-4 h-4 shrink-0" />
                                  <span>Report</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setShowExitGroupPrompt(true);
                                    setShowHeaderThreeDotMenu(false);
                                    setShowMoreSubmenu(false);
                                  }}
                                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-red-400 hover:bg-red-500/10 text-left transition-colors font-medium"
                                >
                                  <LogOut className="w-4 h-4 shrink-0" />
                                  <span>Exit {selectedChat.type === 'group' ? 'Group' : 'Community'}</span>
                                </button>

                                {isUserAdmin && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setShowDeleteGroupPrompt(true);
                                      setShowHeaderThreeDotMenu(false);
                                      setShowMoreSubmenu(false);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-red-400 hover:bg-red-500/10 text-left transition-colors font-medium border-t border-white/5 pt-1.5 mt-0.5"
                                  >
                                    <Trash2 className="w-4 h-4 shrink-0 text-red-500" />
                                    <span>Delete {selectedChat.type === 'group' ? 'Group' : 'Community'}</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
              </div>
            )}

            {/* WhatsApp In-Chat Search Bar Overlay */}
            {showInChatSearch && (
              <div className="bg-[#181b22]/95 border-b border-white/10 px-4 py-2.5 flex items-center gap-3 relative z-10 shadow-xl animate-in slide-in-from-top-2">
                <div className="flex-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 focus-within:border-pink-500/50 transition-colors">
                  <Search className="w-4 h-4 text-zinc-400 shrink-0" />
                  <input
                    type="text"
                    autoFocus
                    value={inChatSearchQuery}
                    onChange={(e) => handleInChatSearch(e.target.value)}
                    placeholder="Search in chat..."
                    className="w-full bg-transparent border-none focus:outline-none text-xs text-zinc-200 placeholder-zinc-500"
                  />
                  {inChatSearchQuery && (
                    <button 
                      type="button"
                      onClick={() => {
                        setInChatSearchQuery('');
                        setInChatSearchResults([]);
                        setInChatSearchIndex(0);
                      }}
                      className="text-zinc-500 hover:text-zinc-300"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Result Counter & Directional Navigation Arrows */}
                {inChatSearchQuery.trim() && (
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-bold text-zinc-400 tabular-nums">
                      {inChatSearchResults.length > 0 ? `${inChatSearchIndex + 1} of ${inChatSearchResults.length}` : 'No matches'}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={inChatSearchResults.length === 0 || inChatSearchIndex === 0}
                        onClick={handleInChatSearchUp}
                        className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        title="Search Upwards (Older messages)"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={inChatSearchResults.length === 0 || inChatSearchIndex === inChatSearchResults.length - 1}
                        onClick={handleInChatSearchDown}
                        className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                        title="Search Downwards (Newer messages)"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowInChatSearch(false);
                    setInChatSearchQuery('');
                    setInChatSearchResults([]);
                    setInChatSearchIndex(0);
                  }}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                  title="Close Search"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* WhatsApp Pinned Message Top Banner */}
            {(() => {
              const currentActiveChat = chats.find(c => c.id === selectedChat.id) || selectedChat;
              if (!currentActiveChat.pinnedMessageId) return null;
              const pinnedMsg = messages.find(m => m.id === currentActiveChat.pinnedMessageId);
              if (!pinnedMsg) return null;
              return (
                <div 
                  onClick={() => handleScrollToMessage(pinnedMsg.id)}
                  className="bg-[#181b22]/95 border-b border-white/10 px-4 py-2 flex items-center justify-between cursor-pointer hover:bg-[#1f232c] transition-colors shadow-md relative z-10 animate-in slide-in-from-top-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-6 h-6 rounded-full bg-pink-600/20 flex items-center justify-center shrink-0">
                      <Pin className="w-3.5 h-3.5 text-pink-400 fill-current rotate-45" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-pink-400 uppercase tracking-wider">Pinned Message</p>
                      <p className="text-xs text-zinc-200 truncate">{pinnedMsg.content || (pinnedMsg.mediaType === 'image' ? '📷 Photo' : pinnedMsg.mediaType === 'video' ? '📹 Video' : 'Voice note')}</p>
                    </div>
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleUnpinMessage(); }} 
                    className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                    title="Unpin"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              );
            })()}

            {/* WhatsApp Disappearing Messages Status Banner */}
            {selectedChat.disappearingTimer && selectedChat.disappearingTimer !== 'off' && (
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDisappearingMessagesModal(true);
                }}
                className="bg-yellow-500/10 border-b border-yellow-500/20 px-4 py-2 flex items-center justify-between cursor-pointer hover:bg-yellow-500/15 transition-colors relative z-10 select-none"
              >
                <div className="flex items-center gap-2 text-xs text-yellow-300">
                  <RotateCcw className="w-3.5 h-3.5 shrink-0 text-yellow-400" />
                  <span className="font-medium">
                    Disappearing messages are turned on ({selectedChat.disappearingTimer === '24h' ? '24 hours' : selectedChat.disappearingTimer === '7d' ? '7 days' : '90 days'}). Messages will disappear after {selectedChat.disappearingTimer === '24h' ? '24 hours' : selectedChat.disappearingTimer === '7d' ? '7 days' : '90 days'}.
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-yellow-400 hover:underline shrink-0">
                  Change
                </span>
              </div>
            )}

            {/* Message Area */}
            <div 
              ref={chatScrollContainerRef}
              onScroll={handleChatScroll}
              className={`flex-1 overflow-y-auto p-4 space-y-4 ${activeTheme.bgClass} no-scrollbar relative transition-opacity duration-150 ${
                loadingMessages ? 'opacity-0' : 'opacity-100'
              }`}
            >
              {!loadingMessages && messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-zinc-500 gap-2">
                  <MessageCircle className="w-12 h-12 opacity-35 text-pink-500" />
                  <p className="text-xs">No messages yet. Say hello!</p>
                </div>
              ) : (
                <>
                  {messages
                    .filter(m => !m.deletedFor?.includes(user.uid))
                    .filter(m => {
                      // Filter cleared chat messages
                      const userClearedTimeStr = selectedChat?.clearedTimestamps?.[user.uid];
                      if (userClearedTimeStr && m.timestamp) {
                        const userClearedTime = new Date(userClearedTimeStr).getTime();
                        const msgTime = typeof m.timestamp === 'string' ? new Date(m.timestamp).getTime() : (m.timestamp?.seconds * 1000);
                        if (msgTime <= userClearedTime) return false;
                      }

                      // Filter disappearing messages
                      if (!selectedChat?.disappearingTimerSeconds) return true;
                      const limitSecs = selectedChat.disappearingTimerSeconds;
                      if (!limitSecs || limitSecs <= 0) return true;

                      if (m.expiresAt) {
                        return new Date(m.expiresAt).getTime() > Date.now();
                      }

                      if (m.timestamp) {
                        const t = typeof m.timestamp === 'string' ? new Date(m.timestamp).getTime() : (m.timestamp?.seconds * 1000);
                        const ageInSeconds = (Date.now() - t) / 1000;
                        return ageInSeconds < limitSecs;
                      }

                      return true;
                    })
                    .map((message, idx, arr) => {
                  const dateHeader = formatWhatsAppDateHeader(message.timestamp);
                  const prevMsg = idx > 0 ? arr[idx - 1] : null;
                  const prevDateHeader = prevMsg ? formatWhatsAppDateHeader(prevMsg.timestamp) : null;
                  const showDateHeader = Boolean(dateHeader && dateHeader !== prevDateHeader);

                  const isOwn = message.senderId === user.uid;
                  const isTextOnly = !message.mediaType || message.mediaType === 'text';
                  const isAudio = message.mediaType === 'audio';
                  const isSingleEmojiMsg = isTextOnly && isSingleEmoji(message.content);
                  const isRead = Boolean(message.readBy && message.readBy.length > 1);
                  const isSelectedForAction = selectedMessages.some(m => m.id === message.id);
                  const isOnlineHidden = selectedChat?.type === 'private' && (
                    currentUserProfile?.showActiveStatus === false ||
                    selectedChat?.otherUser?.showActiveStatus === false
                  );
                  const isSearchMatched = inChatSearchResults.length > 0 && inChatSearchResults[inChatSearchIndex]?.id === message.id;

                  return (
                    <div key={message.id || idx} className="space-y-3">
                      {/* WhatsApp Date Section Header */}
                      {showDateHeader && (
                        <div className="flex justify-center my-3 select-none relative z-0">
                          <span className="bg-[#1c1f26]/90 border border-white/10 text-zinc-300 text-[10px] font-bold px-3 py-1 rounded-full shadow-md">
                            {dateHeader}
                          </span>
                        </div>
                      )}

                      <div 
                        id={`msg-${message.id}`}
                        onTouchStart={(e) => handleTouchStartMessage(e, message)}
                        onTouchMove={(e) => handleTouchMoveMessage(e, message)}
                        onTouchEnd={(e) => handleTouchEndMessage(e, message)}
                      onMouseDown={() => {
                        if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
                        longPressTimerRef.current = setTimeout(() => {
                          toggleSelectMessage(message);
                          if (navigator.vibrate) navigator.vibrate(50);
                        }, 600);
                      }}
                      onMouseUp={() => {
                        if (longPressTimerRef.current) {
                          clearTimeout(longPressTimerRef.current);
                          longPressTimerRef.current = null;
                        }
                      }}
                      onMouseLeave={() => {
                        if (longPressTimerRef.current) {
                          clearTimeout(longPressTimerRef.current);
                          longPressTimerRef.current = null;
                        }
                      }}
                      onClick={() => handleMessageClick(message)}
                      onDoubleClick={() => handleMessageDoubleClick(message)}
                      className={`flex ${isOwn ? 'justify-end' : 'justify-start'} relative mb-1 transition-all rounded-2xl cursor-pointer ${
                        isSelectedForAction 
                          ? 'bg-pink-600/15 -mx-4 px-4 py-1.5 border-l-4 border-pink-500' 
                          : isSearchMatched 
                            ? 'ring-2 ring-pink-500 bg-pink-500/20 p-1.5 rounded-2xl shadow-xl shadow-pink-500/20 scale-[1.01]' 
                            : ''
                      }`}
                    >
                      <div className={`max-w-[85%] sm:max-w-[75%] lg:max-w-md relative ${
                        isSingleEmojiMsg
                          ? 'bg-transparent border-none shadow-none p-1 pr-1'
                          : `${isTextOnly ? 'px-2.5 py-1.5 min-w-[70px]' : isAudio ? 'px-3 py-2 pb-1.5' : (message.mediaType === 'image' || message.mediaType === 'video') ? 'p-1' : 'p-2.5'} ${
                              isOwn 
                                ? `${activeTheme.sentBubbleClass} rounded-2xl rounded-tr-none shadow-xl` 
                                : `${activeTheme.receivedBubbleClass} rounded-2xl rounded-tl-none shadow-xl`
                            }`
                      }`}>
                        
                        {/* WhatsApp Floating Quick Emoji Reactions Bar directly on top of the message bubble */}
                        {quickReactionMessageId === message.id && (
                          <div className={`absolute -top-5 ${isOwn ? 'right-2' : 'left-2'} bg-[#1c1f26]/95 backdrop-blur-xl border border-white/20 rounded-full px-2.5 py-1 shadow-2xl flex items-center gap-1 z-40 animate-in zoom-in-95 duration-150`}>
                            {['👍', '❤️', '😂', '😮', '😢', '🙏'].map(emoji => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleReaction(message, emoji);
                                  setQuickReactionMessageId(null);
                                }}
                                className="w-7 h-7 hover:scale-125 transition-transform flex items-center justify-center text-sm"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Forwarded Tag */}
                        {message.isForwarded && (
                          <div className="flex items-center gap-1 text-[10px] text-pink-400/90 font-medium italic mb-1 px-1">
                            <Forward className="w-3 h-3 text-pink-400" />
                            <span>Forwarded</span>
                          </div>
                        )}

                        {/* WhatsApp Reply Quoted Block */}
                        {!message.isDeleted && message.replyTo && (() => {
                          const targetMsg = messages.find(m => m.id === message.replyTo.id);
                          const isTargetDeleted = targetMsg?.isDeleted;
                          return (
                            <div 
                              onClick={(e) => {
                                e.stopPropagation();
                                handleScrollToMessage(message.replyTo.id);
                              }}
                              className="mb-1.5 p-2 rounded-xl bg-black/40 border-l-4 border-pink-500 text-xs min-w-0 cursor-pointer hover:bg-black/60 transition-colors"
                            >
                              <p className="font-bold text-pink-400 text-[11px] truncate">{message.replyTo.senderName}</p>
                              <p className="text-zinc-300 text-[11px] truncate">
                                {isTargetDeleted ? (
                                  <span className="italic text-zinc-400">This message was deleted</span>
                                ) : (
                                  message.replyTo.mediaType === 'image' ? '📷 Photo' : message.replyTo.mediaType === 'video' ? '📹 Video' : message.replyTo.mediaType === 'audio' ? '🎤 Voice note' : message.replyTo.mediaType === 'file' ? '📁 File' : message.replyTo.content
                                )}
                              </p>
                            </div>
                          );
                        })()}
                        
                        {/* Group sender name annotation or Pin indicator */}
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          {selectedChat.type !== 'private' && !isOwn && (
                            <div className="flex items-center gap-1">
                              <p className="text-[10px] font-bold text-pink-500 uppercase tracking-wider">
                                {message.senderNickname || message.senderName || 'Anonymous'}
                              </p>
                              <VerifiedBadge user={friends.find(f => f.uid === message.senderId) || { isVerified: message.isVerified, isGoldVerified: message.isGoldVerified }} />
                            </div>
                          )}
                          {(chats.find(c => c.id === selectedChat.id)?.pinnedMessageId || selectedChat.pinnedMessageId) === message.id && (
                            <div className="flex items-center gap-1 text-[10px] text-pink-400 font-bold ml-auto bg-pink-500/10 px-1.5 py-0.5 rounded-full border border-pink-500/20">
                              <Pin className="w-3 h-3 text-pink-400 fill-current rotate-45" />
                              <span>Pinned</span>
                            </div>
                          )}
                        </div>

                        {/* Message Content, WhatsApp View Once, or Deleted Placeholder */}
                        {message.isDeleted ? (
                          <div className="flex items-center gap-1.5 text-zinc-400 italic text-xs py-0.5">
                            <Ban className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                            <span>This message was deleted</span>
                          </div>
                        ) : message.isViewOnce ? (() => {
                          const isViewed = Boolean(
                            message.viewedBy?.includes(user.uid) || 
                            (isOwn && message.viewedBy && message.viewedBy.length > 0)
                          );
                          const labelText = isViewed 
                            ? 'Opened' 
                            : message.mediaType === 'image' 
                              ? 'Photo' 
                              : message.mediaType === 'video' 
                                ? 'Video' 
                                : message.mediaType === 'audio' 
                                  ? 'Voice message' 
                                  : 'Media';

                          return (
                            <div 
                              onClick={(e) => {
                                if (selectedMessages.length > 0) {
                                  e.stopPropagation();
                                  toggleSelectMessage(message);
                                  return;
                                }
                                if (isViewed) return;

                                if (message.mediaType === 'audio') {
                                  setViewOnceAudioModal({
                                    url: message.mediaUrl,
                                    duration: message.duration || 0,
                                    message
                                  });
                                  return;
                                }

                                // Open media if image or video
                                if (message.mediaType === 'image' || message.mediaType === 'video') {
                                  // Instantly mark as opened and purge media from cloud storage & database!
                                  handleMarkViewOnceOpened(message);

                                  setFullscreenMedia({ 
                                    url: message.mediaUrl, 
                                    type: message.mediaType, 
                                    caption: message.content !== 'Sent a photo' && message.content !== 'Sent a video' ? message.content : undefined, 
                                    message 
                                  });
                                }
                              }}
                              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl transition-all select-none ${
                                isViewed 
                                  ? 'bg-zinc-800/40 text-zinc-400 border border-white/5 cursor-default' 
                                  : 'bg-white/10 hover:bg-white/15 text-white border border-pink-500/30 cursor-pointer active:scale-95 shadow-md'
                              }`}
                            >
                              <ViewOnceIcon 
                                className={`w-5 h-5 shrink-0 ${isViewed ? 'text-zinc-500' : 'text-pink-400'}`} 
                                active={!isViewed} 
                              />
                              <span className={`text-xs ${isViewed ? 'italic text-zinc-400 font-normal' : 'text-zinc-100 font-bold'}`}>
                                {labelText}
                              </span>
                            </div>
                          );
                        })() : (
                          <>
                            {/* WhatsApp Style Image Bubble */}
                            {message.mediaType === 'image' && (
                              <div 
                                onClick={(e) => {
                                  if (selectedMessages.length > 0) {
                                    e.stopPropagation();
                                    toggleSelectMessage(message);
                                  } else {
                                    setFullscreenMedia({ url: message.mediaUrl, type: 'image', caption: message.content !== 'Sent a photo' ? message.content : undefined, message });
                                  }
                                }}
                                className="relative rounded-2xl overflow-hidden cursor-pointer group select-none bg-zinc-900/60 min-h-[140px] flex flex-col justify-center"
                              >
                                <img 
                                  src={message.mediaUrl} 
                                  alt="Photo" 
                                  loading="eager"
                                  decoding="async"
                                  className="w-full max-h-72 object-cover rounded-2xl transition-opacity duration-200" 
                                />
                              </div>
                            )}

                            {/* WhatsApp Style Video Bubble */}
                            {message.mediaType === 'video' && (
                              <div 
                                onClick={(e) => {
                                  if (selectedMessages.length > 0) {
                                    e.stopPropagation();
                                    toggleSelectMessage(message);
                                  } else {
                                    setFullscreenMedia({ url: message.mediaUrl, type: 'video', caption: message.content !== 'Sent a video' ? message.content : undefined, message });
                                  }
                                }}
                                className="relative rounded-2xl overflow-hidden cursor-pointer group select-none bg-black"
                              >
                                <video 
                                  src={message.mediaUrl} 
                                  onLoadedMetadata={(e) => {
                                    if (message.videoTrim?.start && message.videoTrim.start > 0) {
                                      const v = e.currentTarget;
                                      if (v.duration && isFinite(v.duration)) {
                                        v.currentTime = (message.videoTrim.start / 100) * v.duration;
                                      }
                                    }
                                  }}
                                  onTimeUpdate={(e) => {
                                    if (message.videoTrim) {
                                      const v = e.currentTarget;
                                      if (!v.duration || !isFinite(v.duration)) return;
                                      const startTime = ((message.videoTrim.start || 0) / 100) * v.duration;
                                      const endTime = ((message.videoTrim.end || 100) / 100) * v.duration;
                                      if (v.currentTime < startTime || v.currentTime >= endTime) {
                                        v.currentTime = startTime;
                                      }
                                    }
                                  }}
                                  className="w-full max-h-72 object-cover rounded-2xl opacity-90 group-hover:opacity-100 transition-opacity" 
                                />
                                
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                  <div className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center group-hover:scale-110 group-hover:bg-pink-600 transition-all shadow-xl">
                                    <Play className="w-5 h-5 fill-current ml-0.5" />
                                  </div>
                                </div>

                                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 pt-6 flex items-center justify-between text-white pointer-events-none">
                                  <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/10">
                                    <VideoIcon className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                                    <span className="text-[10px] font-bold">
                                      {message.duration ? formatVNTime(message.duration) : 'Video'}
                                    </span>
                                  </div>

                                  {(!message.content || message.content === 'Sent a video') && (
                                    <div className="flex items-center gap-1 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/10">
                                      <span className="text-[9px] text-zinc-300">
                                        {message.timestamp ? new Date(message.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                                      </span>
                                      {isOwn && (
                                        (isRead && !isOnlineHidden) ? (
                                          <CheckCheck className="w-3 h-3 text-pink-500 shrink-0" title="Read" />
                                        ) : (
                                          <CheckCheck className="w-3 h-3 text-zinc-400 shrink-0" title="Delivered" />
                                        )
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {message.mediaType === 'audio' && (
                              <div className="mb-0">
                                <AudioPlayer 
                                  src={message.mediaUrl} 
                                  played={message.played || message.senderId === user.uid}
                                  timestamp={message.timestamp}
                                  isOwn={isOwn}
                                  readBy={message.readBy}
                                  isOnlineHidden={
                                    selectedChat?.type === 'private' && (
                                      currentUserProfile?.showActiveStatus === false ||
                                      selectedChat?.otherUser?.showActiveStatus === false
                                    )
                                  }
                                  isPlaying={currentlyPlayingSrc === message.mediaUrl}
                                  onPlayStateChange={(isPlaying) => {
                                    if (isPlaying) {
                                      setCurrentlyPlayingSrc(message.mediaUrl);
                                    } else {
                                      if (currentlyPlayingSrc === message.mediaUrl) {
                                        setCurrentlyPlayingSrc(null);
                                      }
                                    }
                                  }}
                                  onPlay={() => handleMarkVoiceNotePlayed(message)}
                                />
                              </div>
                            )}

                            {message.mediaType === 'file' && (
                              <a 
                                href={message.mediaUrl} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="flex items-center gap-3 bg-white/5 border border-white/5 hover:bg-white/10 p-3 rounded-xl mb-2 transition-all"
                              >
                                <div className="w-10 h-10 bg-indigo-500/20 text-indigo-400 rounded-lg flex items-center justify-center shrink-0">
                                  <FileIcon className="w-5 h-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-zinc-100 truncate">{message.fileName || message.content}</p>
                                  <p className="text-[10px] text-zinc-500 mt-0.5">{message.fileSize || 'Unknown size'}</p>
                                </div>
                              </a>
                            )}

                            {/* Text / Caption */}
                            {!(message.mediaType && message.mediaType !== 'text' && (message.content === `Sent a ${message.mediaType}` || message.mediaType === 'audio')) && (
                              isSingleEmojiMsg ? (
                                <div className={`text-6xl select-none leading-none inline-block ${
                                  isHeartEmoji(message.content) 
                                    ? 'animate-[heartbeat_1.2s_infinite_ease-in-out]' 
                                    : 'animate-[float_2.5s_infinite_ease-in-out]'
                                }`}>
                                  {message.content.trim()}
                                </div>
                              ) : (
                                <div className="text-[13px] leading-relaxed break-words select-text">
                                  <span>{message.content}</span>
                                  {/* WhatsApp inline timestamp & receipts space reservation for text messages */}
                                  {isTextOnly && (
                                    <span className="inline-flex items-center gap-1 float-right ml-3.5 mt-1 text-[9px] text-zinc-400 select-none opacity-80 leading-none">
                                      <span>
                                        {message.timestamp 
                                          ? new Date(message.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
                                          : ''}
                                      </span>
                                      {isOwn && (
                                        (isRead && !isOnlineHidden) ? (
                                          <CheckCheck className="w-3.5 h-3.5 text-pink-500 shrink-0" title="Read" />
                                        ) : (
                                          <CheckCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" title="Delivered" />
                                        )
                                      )}
                                    </span>
                                  )}
                                </div>
                              )
                            )}
                          </>
                        )}

                        {/* Reactions Pills Container (Only if message is not deleted) */}
                        {!message.isDeleted && message.reactions && Object.keys(message.reactions).length > 0 && (
                          <div 
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowReactionsModal(message);
                            }}
                            className={`flex items-center gap-0.5 bg-[#1e222a] border border-white/10 rounded-full px-1.5 py-0.5 shadow-md absolute -bottom-3 ${
                              isOwn ? 'right-2' : 'left-2'
                            } z-20 cursor-pointer hover:scale-105 transition-transform`}
                          >
                            {Object.values(message.reactions).slice(0, 3).map((emoji: any, idx: number) => (
                              <span key={idx} className="text-[11px] leading-none">{emoji}</span>
                            ))}
                            {Object.keys(message.reactions).length > 1 && (
                              <span className="text-[9px] font-bold text-zinc-400 ml-0.5">{Object.keys(message.reactions).length}</span>
                            )}
                          </div>
                        )}

                        {/* Timestamp & Read Receipts for Non-Text Media */}
                        {!isAudio && !isTextOnly && (
                          <div className={`flex items-center justify-end gap-1 ${
                            isSingleEmojiMsg 
                              ? 'mt-1 opacity-60 text-right justify-end w-full'
                              : 'mt-0.5 opacity-60 px-1 pb-0.5'
                          }`}>
                            <span className="text-[9px] text-zinc-400">
                              {message.timestamp 
                                ? new Date(message.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
                                : ''}
                            </span>
                            {isOwn && (
                              (isRead && !isOnlineHidden) ? (
                                <CheckCheck className="w-3.5 h-3.5 text-pink-500 shrink-0" title="Read" />
                              ) : (
                                <CheckCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" title="Delivered" />
                              )
                            )}
                          </div>
                        )}

                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Footer Bar */}
            <div className={`border-t border-white/5 bg-[#111317]/50 backdrop-blur-md relative z-10 transition-all duration-200 ${
              showEmojiPicker ? 'pb-[296px] md:pb-4 p-4' : 'p-4'
            }`}>
              {isOtherUserBlocked ? (
                <div 
                  onClick={() => setShowUnblockUserPrompt(true)}
                  className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center justify-center gap-2 text-xs text-red-300 font-medium cursor-pointer hover:bg-red-500/15 transition-colors select-none text-center"
                >
                  <Ban className="w-4 h-4 text-red-400 shrink-0" />
                  <span>You blocked this contact. <strong className="text-pink-400 hover:underline font-bold">Tap to unblock.</strong></span>
                </div>
              ) : canPostMessage ? (
                <div className="flex flex-col gap-2">

                  {/* WhatsApp Style Reply Bar */}
                  {replyToMessage && (
                    <div className="p-2 px-3 rounded-2xl bg-white/10 border-l-4 border-pink-500 flex items-center justify-between shadow-lg animate-in slide-in-from-bottom-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold text-pink-400 truncate">{replyToMessage.senderName || 'User'}</p>
                        <p className="text-xs text-zinc-300 truncate">
                          {replyToMessage.mediaType === 'image' ? '📷 Photo' : replyToMessage.mediaType === 'video' ? '📹 Video' : replyToMessage.mediaType === 'audio' ? '🎤 Voice note' : replyToMessage.mediaType === 'file' ? '📁 File' : replyToMessage.content}
                        </p>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => setReplyToMessage(null)} 
                        className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                  
                  {/* Attachment Button */}
                  <div className="relative" ref={attachmentRef}>
                    <button 
                      onClick={() => setAttachmentMenuOpen(!attachmentMenuOpen)}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all border ${
                        attachmentMenuOpen 
                          ? 'bg-pink-600/10 border-pink-500/30 text-pink-500' 
                          : 'bg-white/5 border-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>

                    {/* Popover Attachment Menu */}
                    {attachmentMenuOpen && (
                      <div className="absolute bottom-12 left-0 bg-[#16191f] border border-white/10 rounded-2xl p-2 w-44 shadow-2xl flex flex-col gap-1 z-50">
                        <button 
                          onClick={() => imageInputRef.current?.click()}
                          className="flex items-center gap-3 p-2 rounded-xl text-xs text-zinc-300 hover:text-white hover:bg-white/5 text-left transition-colors"
                        >
                          <ImageIcon className="w-4 h-4 text-emerald-500" />
                          <span>Photos / Images</span>
                        </button>
                        <button 
                          onClick={() => videoInputRef.current?.click()}
                          className="flex items-center gap-3 p-2 rounded-xl text-xs text-zinc-300 hover:text-white hover:bg-white/5 text-left transition-colors"
                        >
                          <VideoIcon className="w-4 h-4 text-blue-500" />
                          <span>Videos</span>
                        </button>
                        <button 
                          onClick={() => fileInputRef.current?.click()}
                          className="flex items-center gap-3 p-2 rounded-xl text-xs text-zinc-300 hover:text-white hover:bg-white/5 text-left transition-colors"
                        >
                          <FileIcon className="w-4 h-4 text-orange-500" />
                          <span>Documents / Files</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Hidden inputs */}
                  <input 
                    type="file" 
                    ref={imageInputRef} 
                    accept="image/*" 
                    onChange={(e) => handleAttachmentUpload(e, 'image')}
                    className="hidden" 
                  />
                  <input 
                    type="file" 
                    ref={videoInputRef} 
                    accept="video/*" 
                    onChange={(e) => handleAttachmentUpload(e, 'video')}
                    className="hidden" 
                  />
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={(e) => handleAttachmentUpload(e, 'file')}
                    className="hidden" 
                  />

                  {/* Input Field / Voice Note wave status */}
                  {isRecording ? (
                    <div className="flex-1 flex items-center justify-between bg-zinc-900/60 backdrop-blur-lg border border-white/5 rounded-xl px-4 py-2 text-sm text-zinc-300">
                      {/* Left: Pulse Indicator & Time */}
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 bg-red-500 rounded-full shrink-0 ${isRecordingPaused ? '' : 'animate-ping'}`} />
                        <span className="font-semibold tabular-nums text-zinc-200">
                          {formatVNTime(recordingDuration)}
                        </span>
                      </div>

                      {/* Center: Live Waveforms (Pulsing bars when active, static when paused) */}
                      <div className="flex items-center gap-0.5 px-4 h-6 overflow-hidden max-w-[120px] md:max-w-none">
                        <div className={`w-0.5 bg-pink-500 rounded-full h-1 ${isRecordingPaused ? 'opacity-40' : 'animate-[pulse_0.8s_infinite]'}`} />
                        <div className={`w-0.5 bg-pink-500 rounded-full h-3 ${isRecordingPaused ? 'opacity-40' : 'animate-[pulse_0.6s_infinite_0.1s]'}`} />
                        <div className={`w-0.5 bg-pink-500 rounded-full h-2 ${isRecordingPaused ? 'opacity-40' : 'animate-[pulse_0.7s_infinite_0.2s]'}`} />
                        <div className={`w-0.5 bg-pink-500 rounded-full h-4 ${isRecordingPaused ? 'opacity-40' : 'animate-[pulse_0.5s_infinite_0.15s]'}`} />
                        <div className={`w-0.5 bg-pink-500 rounded-full h-2 ${isRecordingPaused ? 'opacity-40' : 'animate-[pulse_0.9s_infinite_0.05s]'}`} />
                        <div className={`w-0.5 bg-pink-500 rounded-full h-3 ${isRecordingPaused ? 'opacity-40' : 'animate-[pulse_0.7s_infinite_0.25s]'}`} />
                        <div className={`w-0.5 bg-pink-500 rounded-full h-1.5 ${isRecordingPaused ? 'opacity-40' : 'animate-[pulse_0.6s_infinite_0.12s]'}`} />
                        <div className={`w-0.5 bg-pink-500 rounded-full h-4 ${isRecordingPaused ? 'opacity-40' : 'animate-[pulse_0.8s_infinite_0.08s]'}`} />
                        <div className={`w-0.5 bg-pink-500 rounded-full h-2 ${isRecordingPaused ? 'opacity-40' : 'animate-[pulse_0.5s_infinite_0.22s]'}`} />
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-3">
                        {/* Discard button */}
                        <button 
                          onClick={discardRecording}
                          type="button"
                          className="w-8 h-8 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 flex items-center justify-center transition-colors border border-red-500/10"
                          title="Discard Recording"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                        {/* Pause / Resume button */}
                        <button 
                          onClick={togglePauseRecording}
                          type="button"
                          className="w-8 h-8 rounded-lg bg-pink-500/10 hover:bg-pink-500/20 text-pink-400 flex items-center justify-center transition-colors border border-pink-500/10"
                          title={isRecordingPaused ? "Resume Recording" : "Pause Recording"}
                        >
                          {isRecordingPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
                        </button>

                        {/* View Once Toggle Button for Voice Notes */}
                        <button
                          type="button"
                          onClick={toggleVNViewOnce}
                          className={`p-1.5 rounded-full border flex items-center justify-center transition-all ${
                            isVNViewOnce 
                              ? 'bg-pink-600/30 border-pink-500 text-pink-400 shadow-lg shadow-pink-600/30 scale-105' 
                              : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                          }`}
                          title={isVNViewOnce ? "Voice message set to view once" : "Set voice message to view once"}
                        >
                          <ViewOnceIcon className="w-5 h-5" active={isVNViewOnce} />
                        </button>

                        {/* Send button */}
                        <button 
                          onClick={stopRecording}
                          type="button"
                          className="w-8 h-8 rounded-lg bg-pink-600 hover:bg-pink-700 text-white flex items-center justify-center transition-all active:scale-95 shadow-lg shadow-pink-600/20"
                          title="Send Voice Note"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center bg-white/5 border border-white/5 focus-within:border-pink-500/30 focus-within:outline-none rounded-xl px-3 py-1 backdrop-blur-sm transition-all relative">
                      <button
                        ref={emojiButtonRef}
                        type="button"
                        onClick={handleEmojiButtonToggle}
                        className="text-zinc-400 hover:text-white transition-colors p-1.5 focus:outline-none shrink-0"
                        title={showEmojiPicker ? "Show Keyboard" : "Add Emoji"}
                      >
                        {showEmojiPicker ? (
                          <Keyboard className="w-4 h-4" />
                        ) : (
                          <Smile className="w-4 h-4" />
                        )}
                      </button>
                      <input
                        ref={messageInputRef}
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendTextMessage()}
                        onFocus={handleInputFocus}
                        placeholder="Type a message..."
                        className="flex-1 bg-transparent border-none focus:outline-none focus:ring-0 px-2 py-1.5 text-sm text-zinc-200 placeholder-zinc-500"
                      />
                    </div>
                  )}

                  {/* Submit / Camera / Recorder Buttons */}
                  {!isRecording && (
                    <button
                      type="button"
                      onClick={handleCameraIconClick}
                      className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 text-zinc-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all active:scale-95 shrink-0"
                      title="Camera (Snap photo or record video)"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                  )}

                  {/* Hidden Native Camera Input */}
                  <input 
                    type="file" 
                    ref={cameraInputRef} 
                    accept="image/*,video/*" 
                    capture="environment" 
                    onChange={handleCameraUpload}
                    className="hidden" 
                  />

                  {newMessage.trim() ? (
                    <button
                      onClick={handleSendTextMessage}
                      className="w-10 h-10 rounded-xl bg-pink-600 hover:bg-pink-700 flex items-center justify-center text-white transition-all shadow-lg shadow-pink-600/20 active:scale-95 shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  ) : (
                    !isRecording && (
                      <button
                        onClick={startRecording}
                        className="w-10 h-10 rounded-xl bg-white/5 border border-white/5 text-zinc-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-all active:scale-95 shrink-0"
                        title="Record Voice Note"
                      >
                        <Mic className="w-4 h-4" />
                      </button>
                    )
                  )}

                </div>
              </div>
              ) : (
                <div className="flex items-center justify-center gap-2 py-2 bg-indigo-950/20 border border-indigo-500/20 rounded-xl text-[10px] font-black uppercase tracking-widest text-indigo-400">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Only admins can broadcast messages in this community</span>
                </div>
              )}

              {/* Emoji Picker Popover (Rendered at Footer Bar level to prevent clipping and floating overlay shifts) */}
              {showEmojiPicker && (
                <div 
                  ref={emojiPickerRef}
                  className="absolute bottom-0 md:bottom-[72px] left-0 right-0 md:left-4 lg:left-[64px] md:right-auto w-full md:w-80 max-w-[calc(100%-2rem)] h-[280px] md:h-80 bg-[#16191f]/95 border-x-0 border-b-0 md:border border-t border-white/10 md:rounded-2xl rounded-t-2xl rounded-b-none shadow-2xl z-50 flex flex-col p-3 backdrop-blur-md select-none"
                >
                  {/* Search Input (Top) */}
                  <div className="relative shrink-0 mb-2">
                    <input
                      type="text"
                      value={emojiSearch}
                      onChange={(e) => {
                        setEmojiSearch(e.target.value);
                        if (e.target.value) {
                          setActiveEmojiTab('Search');
                        } else {
                          setActiveEmojiTab('All');
                        }
                      }}
                      placeholder="Search emojis..."
                      className="w-full bg-white/5 border border-white/5 focus:border-pink-500/30 focus:outline-none focus:ring-0 rounded-xl pl-9 pr-8 py-2 text-xs text-zinc-200 placeholder-zinc-500 transition-all"
                    />
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    {emojiSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setEmojiSearch('');
                          setActiveEmojiTab('All');
                        }}
                        className="text-zinc-500 hover:text-white absolute right-3 top-1/2 -translate-y-1/2 text-xs p-1 focus:outline-none"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Emojis Scrollable Area */}
                  <div 
                    ref={emojiScrollContainerRef}
                    onScroll={handleEmojiScroll}
                    className="flex-1 overflow-y-auto no-scrollbar pr-1 pb-1"
                  >
                    {emojiSearch ? (
                      // Search Results Flat Grid or Single Category Tab Filter
                      getFilteredEmojis().length > 0 ? (
                        <div className="grid grid-cols-7 gap-1">
                          {getFilteredEmojis().map((emoji, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setNewMessage(prev => prev + emoji.char)}
                              className="text-2xl hover:bg-white/10 active:scale-95 rounded p-1 transition-all flex items-center justify-center focus:outline-none select-none"
                              title={emoji.tags}
                            >
                              {emoji.char}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-zinc-500 text-xs gap-1">
                          <span>No matching emojis found</span>
                          <span>😢</span>
                        </div>
                      )
                    ) : (
                      // Grouped Categories Group (Full list scrolled dynamically)
                      <div className="flex flex-col gap-4">
                        {EMOJI_CATEGORIES.map((cat) => {
                          const catEmojis = EMOJI_DB.filter(e => e.category === cat);
                          return (
                            <div 
                              key={cat} 
                              id={`emoji-sec-${cat}`}
                              className="flex flex-col"
                            >
                              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-2 select-none">
                                {cat}
                              </span>
                              <div className="grid grid-cols-7 gap-1">
                                {catEmojis.map((emoji, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setNewMessage(prev => prev + emoji.char)}
                                    className="text-2xl hover:bg-white/10 active:scale-95 rounded p-1 transition-all flex items-center justify-center focus:outline-none select-none"
                                    title={emoji.tags}
                                  >
                                    {emoji.char}
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Category Selector Bar (Bottom, WhatsApp Style) */}
                  {!emojiSearch && (
                    <div className="flex justify-around items-center pt-2 mt-1 border-t border-white/5 shrink-0 text-sm">
                      <button
                        type="button"
                        onClick={() => handleCategoryTabClick('All')}
                        className={`px-2.5 py-1 text-xs rounded-lg font-bold transition-all focus:outline-none ${
                          activeEmojiTab === 'All'
                            ? 'bg-pink-600/20 text-pink-500 scale-105' 
                            : 'text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        All
                      </button>
                      {EMOJI_CATEGORIES.map((cat) => {
                        const isActive = activeEmojiTab === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => handleCategoryTabClick(cat)}
                            className={`p-1.5 rounded-lg transition-all focus:outline-none ${
                              isActive 
                                ? 'bg-pink-600/20 text-pink-500 scale-110' 
                                : 'text-zinc-500 hover:text-zinc-300'
                            }`}
                            title={cat}
                          >
                            {cat === 'Smileys' ? '😀' : 
                             cat === 'Gestures' ? '👍' : 
                             cat === 'Hearts & Symbols' ? '❤️' : 
                             cat === 'Animals & Nature' ? '🐶' : 
                             cat === 'Food & Drink' ? '🍕' : '🎮'}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Welcome Screen */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center relative overflow-hidden bg-gradient-to-b from-[#0a0b0d] to-[#0e1014]">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-pink-600/5 rounded-full blur-[100px] pointer-events-none" />
            <div className="max-w-md relative z-10 space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-pink-600/10 border border-pink-500/20 flex items-center justify-center mx-auto shadow-xl shadow-pink-600/5">
                <MessageCircle className="w-8 h-8 text-pink-500" />
              </div>
              <h3 className="text-xl font-bold text-zinc-200">StudentPreneur Chat</h3>
              <p className="text-zinc-500 text-xs leading-relaxed">
                Connect and collaborate with student entrepreneurs across Nigeria. Send secure messages, pictures, videos, files, and voice notes.
              </p>
              <Button 
                onClick={() => setShowNewChatModal(true)} 
                className="bg-white text-black hover:bg-zinc-200 font-bold uppercase tracking-wider text-[10px] px-6 py-2.5 rounded-xl shadow-xl transition-all active:scale-95"
              >
                Start Conversation
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: NEW CHAT / CONVERSATION */}
      {showNewChatModal && (
        <div 
          onClick={() => setShowNewChatModal(false)}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
          >
            <div className="p-4 border-b border-white/5 flex items-center justify-between">
              <h3 className="font-bold text-zinc-200 text-sm uppercase tracking-wider">New Conversation</h3>
              <button onClick={() => setShowNewChatModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            {/* Options */}
            <div className="p-3 border-b border-white/5 flex gap-2">
              <button 
                onClick={() => { setShowCreateModal('group'); setShowNewChatModal(false); }}
                className="flex-1 bg-white/5 hover:bg-white/10 border border-white/5 py-2 px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-bold text-zinc-300 hover:text-white transition-all active:scale-98"
              >
                <Users className="w-4 h-4 text-pink-500" />
                <span>New Group</span>
              </button>
              <button 
                onClick={() => { setShowCreateModal('community'); setShowNewChatModal(false); }}
                className="flex-1 bg-white/5 hover:bg-white/10 border border-white/5 py-2 px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-bold text-zinc-300 hover:text-white transition-all active:scale-98"
              >
                <Radio className="w-4 h-4 text-indigo-500" />
                <span>New Community</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-white/5 p-2">
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-black p-2">Friends List (Mutuals)</p>
              {friends.length === 0 ? (
                <div className="text-center py-8 text-zinc-500">
                  <p className="text-xs">Follow people to chat with them!</p>
                  <p className="text-[10px] text-zinc-600 mt-1">Friends are users who follow each other mutually.</p>
                </div>
              ) : (
                friends.map(friend => (
                  <button
                    key={friend.id}
                    onClick={() => startOrGetPrivateChat(friend)}
                    className="w-full p-2.5 rounded-xl hover:bg-white/5 flex items-center gap-3 transition-colors text-left"
                  >
                    <img 
                      src={friend.profileUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${friend.id}`}
                      alt={friend.name}
                      className="w-9 h-9 rounded-full object-cover border border-white/5"
                    />
                    <div className="leading-tight">
                      <p className="text-xs font-bold text-zinc-200 flex items-center gap-1">
                        {friend.name}
                        <VerifiedBadge user={friend} />
                      </p>
                      <p className="text-[10px] text-zinc-500">@{friend.nickname || 'studentpreneur'}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: CREATE GROUP OR COMMUNITY */}
      {showCreateModal && (
        <div 
          onClick={() => setShowCreateModal(null)}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
          >
            <div className="p-4 border-b border-white/5 flex items-center justify-between">
              <h3 className="font-bold text-zinc-200 text-sm uppercase tracking-wider">
                Create {showCreateModal === 'group' ? 'Group' : 'Community'}
              </h3>
              <button onClick={() => setShowCreateModal(null)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-4 space-y-4 flex-1 overflow-y-auto no-scrollbar">
              {/* Group / Community Picture Upload */}
              <div className="flex flex-col items-center gap-2">
                <div 
                  onClick={() => createGroupPicInputRef.current?.click()}
                  className="w-20 h-20 rounded-2xl bg-white/5 border border-dashed border-white/20 flex flex-col items-center justify-center cursor-pointer hover:bg-white/10 transition-all overflow-hidden relative group"
                >
                  {createGroupAvatar ? (
                    <img src={createGroupAvatar} className="w-full h-full object-cover" />
                  ) : (
                    <>
                      <Camera className="w-6 h-6 text-pink-400 group-hover:scale-110 transition-transform" />
                      <span className="text-[9px] font-bold text-zinc-400 mt-1">Add Image</span>
                    </>
                  )}
                  {isUploadingGroupPic && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-[10px] text-pink-400 font-bold">Uploading...</div>
                  )}
                </div>
                <input 
                  type="file" 
                  ref={createGroupPicInputRef} 
                  accept="image/*" 
                  onChange={handleCreateGroupPicUpload}
                  className="hidden" 
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Name</label>
                <input 
                  type="text" 
                  placeholder={`E.g. Nigeria Devs ${showCreateModal === 'group' ? 'Group' : 'Announcements'}`}
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-pink-500/30 focus:outline-none rounded-xl px-3 py-2 text-sm text-zinc-200"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Description</label>
                <textarea 
                  placeholder="What is this conversation about?"
                  value={createDescription}
                  onChange={(e) => setCreateDescription(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 focus:border-pink-500/30 focus:outline-none rounded-xl px-3 py-2 text-sm text-zinc-200 min-h-16 resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Select Members</label>
                <div className="border border-white/5 bg-white/5 rounded-xl p-2 max-h-40 overflow-y-auto divide-y divide-white/5 no-scrollbar">
                  {friends.length === 0 ? (
                    <p className="text-[10px] text-zinc-500 p-2">No friends available to add</p>
                  ) : (
                    friends.map(friend => {
                      const isSelected = selectedFriendsForCreate.includes(friend.id);
                      return (
                        <button
                          key={friend.id}
                          onClick={() => {
                            setSelectedFriendsForCreate(prev => 
                              isSelected ? prev.filter(id => id !== friend.id) : [...prev, friend.id]
                            );
                          }}
                          className={`w-full p-2 flex items-center justify-between rounded-lg transition-colors text-left ${
                            isSelected ? 'bg-pink-500/10' : 'hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <img src={friend.profileUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${friend.id}`} className="w-8 h-8 rounded-full" />
                            <span className="text-xs font-bold text-zinc-200">{friend.name}</span>
                          </div>
                          <div className={`w-4 h-4 rounded border flex items-center justify-center ${
                            isSelected ? 'bg-pink-600 border-pink-500 text-white' : 'border-zinc-600'
                          }`}>
                            {isSelected && <Check className="w-3 h-3" />}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-white/5 bg-white/5 flex gap-2">
              <Button onClick={() => setShowCreateModal(null)} variant="outline" className="flex-1 bg-transparent border-white/10 hover:bg-white/5 text-zinc-300">
                Cancel
              </Button>
              <Button onClick={handleCreateGroupOrCommunity} className="flex-1 bg-pink-600 hover:bg-pink-700 text-white font-bold">
                Create
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER: GROUP/COMMUNITY DETAILS */}
      {showInfoDrawer && selectedChat && (
        <div 
          onClick={() => setShowInfoDrawer(false)}
          className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-sm animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#111317] border-l border-white/5 h-full flex flex-col shadow-2xl relative"
          >
            <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/5">
              <h3 className="font-bold text-sm uppercase tracking-wider text-zinc-300">
                {selectedChat.type === 'private' ? 'Chat Info' : `${selectedChat.type === 'group' ? 'Group' : 'Community'} Info`}
              </h3>
              <button onClick={() => setShowInfoDrawer(false)} className="p-1 rounded-lg hover:bg-white/5 text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6 no-scrollbar">
              
              {/* Display Header / Edit Picture & Details */}
              <div className="text-center space-y-3 py-4">
                <div className="relative inline-block group">
                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-zinc-700 to-zinc-800 border border-white/10 flex items-center justify-center mx-auto shadow-2xl overflow-hidden">
                    {selectedChat.avatar ? (
                      <img src={selectedChat.avatar} className="w-full h-full object-cover" />
                    ) : selectedChat.type === 'private' ? (
                      <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=${selectedChat.id}`} className="w-full h-full object-cover" />
                    ) : (
                      <Users className="w-10 h-10 text-zinc-400" />
                    )}
                  </div>
                  {selectedChat.type !== 'private' && isUserAdmin && (
                    <button
                      type="button"
                      onClick={() => groupPicInputRef.current?.click()}
                      className="absolute bottom-0 right-0 p-2 rounded-xl bg-pink-600 text-white shadow-lg border border-white/20 hover:bg-pink-700 transition-transform active:scale-95"
                      title="Edit Group Picture"
                    >
                      <Camera className="w-4 h-4" />
                    </button>
                  )}
                  <input 
                    type="file" 
                    ref={groupPicInputRef} 
                    accept="image/*" 
                    onChange={handleGroupPicUpload} 
                    className="hidden" 
                  />
                </div>

                {!isEditingGroupInfo ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-center gap-2">
                      <h4 className="font-black text-xl text-zinc-100">{selectedChat.name}</h4>
                      {selectedChat.type !== 'private' && isUserAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditGroupName(selectedChat.name || '');
                            setEditGroupDesc(selectedChat.description || '');
                            setIsEditingGroupInfo(true);
                          }}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                          title="Edit Group Name & Description"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    {selectedChat.type !== 'private' && selectedChat.description && (
                      <p className="text-xs text-zinc-400 bg-white/5 p-3 rounded-2xl border border-white/5 text-left leading-relaxed">
                        {selectedChat.description}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 bg-white/5 p-3 rounded-2xl border border-white/10 text-left animate-fade-in">
                    <div>
                      <label className="text-[10px] font-black uppercase text-zinc-400 mb-1 block">Group Name</label>
                      <input 
                        type="text"
                        value={editGroupName}
                        onChange={(e) => setEditGroupName(e.target.value)}
                        className="w-full bg-white/10 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-pink-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase text-zinc-400 mb-1 block">Description</label>
                      <textarea 
                        value={editGroupDesc}
                        onChange={(e) => setEditGroupDesc(e.target.value)}
                        className="w-full bg-white/10 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-pink-500 min-h-16 resize-none"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsEditingGroupInfo(false)}
                        className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-zinc-400 font-bold"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveGroupInfo}
                        className="px-3 py-1 rounded-lg bg-pink-600 hover:bg-pink-700 text-xs text-white font-bold"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Disappearing Messages Setting */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDisappearingMessagesModal(true);
                  setShowInfoDrawer(false);
                }}
                className="w-full flex items-center justify-between p-3.5 bg-white/5 border border-white/5 rounded-2xl shadow-md hover:bg-white/10 transition-colors text-left"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400">
                    <RotateCcw className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-zinc-200">Disappearing Messages</p>
                    <p className="text-[10px] text-zinc-400 font-medium">
                      {selectedChat.disappearingTimer === '24h' ? '24 Hours' : selectedChat.disappearingTimer === '7d' ? '7 Days' : selectedChat.disappearingTimer === '90d' ? '90 Days' : 'Off'}
                    </p>
                  </div>
                </div>
                <span className="text-zinc-500 font-bold text-xs">›</span>
              </button>

              {/* Admin Lock Toggle: Only Admins Can Send Messages */}
              {selectedChat.type !== 'private' && isUserAdmin && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3.5 bg-white/5 border border-white/5 rounded-2xl shadow-md">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-pink-400">
                        <Lock className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-zinc-200">Lock Messages</p>
                        <p className="text-[10px] text-zinc-400">Only admins can send messages</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleOnlyAdminsCanSend}
                      className={`w-11 h-6 rounded-full p-1 transition-colors relative ${selectedChat.onlyAdminsCanSend ? 'bg-pink-600' : 'bg-zinc-700'}`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${selectedChat.onlyAdminsCanSend ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3.5 bg-white/5 border border-white/5 rounded-2xl shadow-md">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                        <UserPlus className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-zinc-200">Add Other Members</p>
                        <p className="text-[10px] text-zinc-400">Allow all members to add new people</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleAllowMembersToAddOthers}
                      className={`w-11 h-6 rounded-full p-1 transition-colors relative ${selectedChat.allowMembersToAddOthers ? 'bg-pink-600' : 'bg-zinc-700'}`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${selectedChat.allowMembersToAddOthers ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>
                </div>
              )}

              {/* Members listing */}
              {selectedChat.type !== 'private' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                      Members ({selectedChat.members?.length || 0})
                    </span>
                    {(isUserAdmin || selectedChat.allowMembersToAddOthers) && (
                      <button 
                        onClick={() => { setShowAddMembersModal(true); setShowInfoDrawer(false); }}
                        className="text-xs font-bold text-pink-500 hover:text-pink-400 flex items-center gap-1 active:scale-95 transition-transform"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto border border-white/5 bg-white/5 rounded-2xl p-2 no-scrollbar">
                    {selectedChat.members?.map((mId: string) => {
                      const isMe = mId === user.uid;
                      const friendObj = friends.find(f => f.id === mId);
                      const memberName = isMe ? 'You' : (friendObj?.name || `User ID: ${mId.substring(0,6)}...`);
                      const memberAvatar = isMe ? user.photoURL : friendObj?.profileUrl;
                      const isAdmin = selectedChat.admins?.includes(mId) || selectedChat.createdById === mId;

                      return (
                        <div key={mId} className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img 
                              src={memberAvatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${mId}`} 
                              className="w-7 h-7 rounded-full object-cover shrink-0" 
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-zinc-200 truncate">{memberName}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isAdmin && (
                              <span className="text-[8px] bg-pink-500/20 text-pink-400 border border-pink-500/30 px-1.5 py-0.5 rounded-full font-black uppercase tracking-wider">
                                ADMIN
                              </span>
                            )}

                            {/* Admin Management Actions for other members */}
                            {isUserAdmin && !isMe && (
                              <div className="flex items-center gap-1">
                                {isAdmin ? (
                                  <button
                                    type="button"
                                    onClick={() => setAdminActionModal({ type: 'demote', memberId: mId, memberName })}
                                    className="p-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white text-[10px] font-bold px-2 transition-all"
                                    title="Demote to Regular Member"
                                  >
                                    Dismiss Admin
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setAdminActionModal({ type: 'promote', memberId: mId, memberName })}
                                    className="p-1 rounded-lg bg-pink-600/20 hover:bg-pink-600/40 text-pink-400 text-[10px] font-bold px-2 border border-pink-500/30 transition-all"
                                    title="Make Group Admin"
                                  >
                                    Make Admin
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => setMemberToRemove({ id: mId, name: memberName })}
                                  className="p-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 text-[10px] font-bold px-2 border border-red-500/10 transition-all flex items-center gap-1"
                                  title="Remove Member"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Remove</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Metadata Details */}
              <div className="border border-white/5 bg-white/5 p-4 rounded-2xl space-y-2 text-xs text-zinc-400">
                <div className="flex justify-between">
                  <span>Type:</span>
                  <span className="font-bold text-zinc-200 capitalize">{selectedChat.type}</span>
                </div>
                <div className="flex justify-between">
                  <span>Created:</span>
                  <span className="font-bold text-zinc-200">
                    {selectedChat.createdAt ? new Date(selectedChat.createdAt.seconds * 1000).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
              </div>

              {/* Action Buttons: Clear Chat & Exit Group */}
              <div className="pt-2 border-t border-white/5 space-y-2">
                {selectedChat.type === 'private' && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isOtherUserBlocked) {
                        setShowUnblockUserPrompt(true);
                      } else {
                        setShowBlockUserPrompt(true);
                      }
                      setShowInfoDrawer(false);
                    }}
                    className={`w-full py-3 px-4 rounded-2xl font-bold text-xs border transition-all flex items-center justify-center gap-2 active:scale-95 ${
                      isOtherUserBlocked ? 'bg-white/5 hover:bg-white/10 text-zinc-300 border-white/5' : 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/20'
                    }`}
                  >
                    <Ban className="w-4 h-4" />
                    <span>{isOtherUserBlocked ? 'Unblock Contact' : 'Block Contact'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowClearChatPrompt(true);
                    setShowInfoDrawer(false);
                  }}
                  className="w-full py-3 px-4 rounded-2xl bg-white/5 hover:bg-white/10 text-red-400 font-bold text-xs border border-white/5 transition-all flex items-center justify-center gap-2 active:scale-95"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Clear Chat</span>
                </button>

                {selectedChat.type !== 'private' && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowExitGroupPrompt(true);
                      setShowInfoDrawer(false);
                    }}
                    className="w-full py-3 px-4 rounded-2xl bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold text-xs border border-red-500/20 transition-all flex items-center justify-center gap-2 active:scale-95"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Exit Group</span>
                  </button>
                )}

                {/* Admin Action: Delete Group or Community */}
                {selectedChat.type !== 'private' && isUserAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteGroupPrompt(true);
                      setShowInfoDrawer(false);
                    }}
                    className="w-full py-3 px-4 rounded-2xl bg-red-600/20 hover:bg-red-600/30 text-red-300 font-bold text-xs border border-red-500/30 transition-all flex items-center justify-center gap-2 active:scale-95"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete {selectedChat.type === 'group' ? 'Group' : 'Community'}</span>
                  </button>
                )}
              </div>

            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: ADD MEMBERS TO GROUP/COMMUNITY */}
      {showAddMembersModal && selectedChat && (
        <div 
          onClick={() => setShowAddMembersModal(false)}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
          >
            <div className="p-4 border-b border-white/5 flex items-center justify-between">
              <h3 className="font-bold text-zinc-200 text-sm uppercase tracking-wider">Add Members</h3>
              <button onClick={() => setShowAddMembersModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-4 flex-1 overflow-y-auto no-scrollbar">
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-black mb-3">Add friends who are not in this chat</p>
              
              <div className="space-y-2">
                {/* List friends who are not currently members */}
                {(() => {
                  const nonMembers = friends.filter(f => !selectedChat.members?.includes(f.id));
                  if (nonMembers.length === 0) {
                    return <p className="text-xs text-zinc-500 text-center py-8">All your friends are already members!</p>;
                  }
                  
                  return nonMembers.map(friend => (
                    <button
                      key={friend.id}
                      onClick={() => handleAddMembersToChat([friend.id])}
                      className="w-full p-2.5 rounded-xl hover:bg-white/5 flex items-center gap-3 transition-colors text-left"
                    >
                      <img src={friend.profileUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${friend.id}`} className="w-8 h-8 rounded-full" />
                      <div className="leading-tight">
                        <p className="text-xs font-bold text-zinc-200">{friend.name}</p>
                        <p className="text-[10px] text-zinc-500">Add to {selectedChat.type}</p>
                      </div>
                    </button>
                  ));
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Camera & WhatsApp-Style Preview Modal */}
      {showCameraModal && (
        <div className="fixed inset-0 z-[100002] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-between p-3 sm:p-6 animate-in fade-in duration-200 select-none">
          {/* Header */}
          <div className="w-full max-w-lg flex items-center justify-between z-20">
            <button 
              type="button"
              onClick={closeCameraModal}
              className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all focus:outline-none"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>

            {capturedMedia ? (
              // WhatsApp Preview Header: Retake Button, File Size Badge, Crop & Rotation Tools
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCapturedMedia(null)}
                  className="px-3 py-1 rounded-full bg-red-600/30 hover:bg-red-600 border border-red-500/40 text-[11px] font-bold text-red-300 hover:text-white transition-all"
                  title="Discard & Retake"
                >
                  🔄 Retake
                </button>

                <div className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-[11px] font-bold text-zinc-300">
                  {formatBytes(capturedMedia.blob.size)}
                </div>

                {capturedMedia.type === 'video' && (
                  <div className="flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 border border-white/10 text-[11px] font-bold text-pink-400">
                    <span>Trim: {videoTrim.start}% - {videoTrim.end}%</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setMediaRotation(r => (r + 90) % 360)}
                  className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all"
                  title="Rotate / Orient"
                >
                  <RotateCcw className="w-4.5 h-4.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setMediaFitMode(m => m === 'contain' ? 'cover' : 'contain')}
                  className={`p-2 rounded-full transition-all ${mediaFitMode === 'cover' ? 'bg-pink-600 text-white' : 'bg-white/10 text-zinc-300 hover:bg-white/20'}`}
                  title="Crop / Fit View"
                >
                  <Crop className="w-4.5 h-4.5" />
                </button>
              </div>
            ) : isCameraTargetStatus ? (
              <div className="px-4 py-1.5 rounded-full bg-white/10 border border-white/10 text-xs font-bold text-white flex items-center gap-2">
                <Camera className="w-4 h-4 text-pink-500" />
                <span>{statusCreateType === 'video' ? 'Video Recorder Mode' : 'Photo Camera Mode'}</span>
              </div>
            ) : (
              <div className="flex bg-white/10 p-1 rounded-full border border-white/10 text-xs font-bold">
                <button 
                  type="button"
                  onClick={() => { 
                    if (capturedMedia) {
                      if (window.confirm(`Discard current ${capturedMedia.type} to take a photo?`)) {
                        setCapturedMedia(null);
                        setCameraMode('photo');
                      }
                    } else {
                      setCameraMode('photo');
                    }
                  }}
                  className={`px-4 py-1 rounded-full transition-all ${cameraMode === 'photo' ? 'bg-pink-600 text-white' : 'text-zinc-400 hover:text-white'}`}
                >
                  PHOTO
                </button>
                <button 
                  type="button"
                  onClick={() => { 
                    if (capturedMedia) {
                      if (window.confirm(`Discard current ${capturedMedia.type} to record a video?`)) {
                        setCapturedMedia(null);
                        setCameraMode('video');
                      }
                    } else {
                      setCameraMode('video');
                    }
                  }}
                  className={`px-4 py-1 rounded-full transition-all ${cameraMode === 'video' ? 'bg-pink-600 text-white' : 'text-zinc-400 hover:text-white'}`}
                >
                  VIDEO
                </button>
              </div>
            )}

            {!capturedMedia && <div className="w-9" />}
          </div>

          {/* Viewfinder / Captured Media Replay Area */}
          <div className="w-full max-w-lg flex-1 my-2 bg-zinc-950 rounded-3xl overflow-hidden relative border border-white/10 shadow-2xl flex items-center justify-center">
            {capturedMedia ? (
              capturedMedia.type === 'image' ? (
                <div className="w-full h-full flex items-center justify-center overflow-hidden p-2">
                  <img 
                    src={capturedMedia.url} 
                    alt="Snap preview" 
                    className={`max-w-full max-h-full transition-transform duration-300 ${mediaFitMode === 'cover' ? 'w-full h-full object-cover' : 'object-contain'}`}
                    style={{ transform: `rotate(${mediaRotation}deg)` }}
                  />
                </div>
              ) : (
                <div 
                  onClick={() => {
                    const video = cameraPreviewVideoRef.current;
                    if (!video) return;
                    if (video.paused) {
                      video.play();
                      setIsCameraPreviewPlaying(true);
                    } else {
                      video.pause();
                      setIsCameraPreviewPlaying(false);
                    }
                  }}
                  className="w-full h-full flex items-center justify-center bg-black relative cursor-pointer group select-none"
                >
                  <video 
                    ref={cameraPreviewVideoRef}
                    key={capturedMedia.url}
                    src={capturedMedia.url} 
                    autoPlay 
                    loop 
                    playsInline 
                    onTimeUpdate={(e) => {
                      const v = e.currentTarget;
                      if (!v.duration || !isFinite(v.duration)) return;
                      const startTime = (videoTrim.start / 100) * v.duration;
                      const endTime = (videoTrim.end / 100) * v.duration;
                      if (v.currentTime < startTime || v.currentTime >= endTime) {
                        v.currentTime = startTime;
                      }
                    }}
                    className={`w-full h-full object-cover transition-transform duration-300 ${mediaFitMode === 'cover' ? 'object-cover' : 'object-contain'}`}
                    style={{ transform: `rotate(${mediaRotation}deg)` }}
                  />

                  {/* Central WhatsApp Play / Pause Button Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                    <div className={`w-16 h-16 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-2xl transition-all duration-200 ${
                      isCameraPreviewPlaying ? 'opacity-0 group-hover:opacity-100 scale-95' : 'opacity-100 scale-105 bg-pink-600/80 border-pink-400'
                    }`}>
                      {isCameraPreviewPlaying ? (
                        <Pause className="w-8 h-8 text-white fill-white" />
                      ) : (
                        <Play className="w-8 h-8 text-white fill-white ml-1" />
                      )}
                    </div>
                  </div>
                </div>
              )
            ) : (
              <>
                <video 
                  ref={cameraVideoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  className="w-full h-full object-cover"
                />
                {isRecordingVideo && (
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-600/80 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-2 text-white text-xs font-bold animate-pulse shadow-lg">
                    <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                    <span>{formatVNTime(videoDuration)}</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Bottom WhatsApp-Style Caption Bar & Video Trimmer */}
          <div className="w-full max-w-lg z-20 flex flex-col gap-3">
            {capturedMedia ? (
              <>
                {/* WhatsApp Video Filmstrip Dual Handle Trimmer Bar */}
                {capturedMedia.type === 'video' && (
                  <div className="bg-[#181a20]/90 border border-white/10 backdrop-blur-xl rounded-2xl p-3 px-4 flex flex-col gap-2 shadow-2xl">
                    <div className="flex items-center justify-between text-[11px] font-black tracking-wider uppercase text-zinc-300">
                      <span className="flex items-center gap-1.5 text-pink-400">
                        <Crop className="w-3.5 h-3.5" />
                        <span>Trim Duration</span>
                      </span>
                      <span className="text-zinc-400 font-mono">
                        {videoTrim.start}% — {videoTrim.end}%
                      </span>
                    </div>

                    {/* Filmstrip Dual Drag Trimmer Container */}
                    <div 
                      onMouseDown={(e) => {
                        e.preventDefault();
                        const targetEl = e.currentTarget;
                        const handleDrag = (clientX: number) => {
                          const rect = targetEl.getBoundingClientRect();
                          if (rect.width <= 0) return;
                          const percent = Math.round(Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100)));
                          const distToStart = Math.abs(percent - videoTrim.start);
                          const distToEnd = Math.abs(percent - videoTrim.end);
                          if (distToStart < distToEnd) {
                            setVideoTrim(prev => ({ ...prev, start: Math.min(percent, prev.end - 5) }));
                          } else {
                            setVideoTrim(prev => ({ ...prev, end: Math.max(percent, prev.start + 5) }));
                          }
                        };
                        handleDrag(e.clientX);
                        const onMove = (moveEv: MouseEvent) => handleDrag(moveEv.clientX);
                        const onUp = () => {
                          window.removeEventListener('mousemove', onMove);
                          window.removeEventListener('mouseup', onUp);
                        };
                        window.addEventListener('mousemove', onMove);
                        window.addEventListener('mouseup', onUp);
                      }}
                      onTouchStart={(e) => {
                        const targetEl = e.currentTarget;
                        const handleDrag = (clientX: number) => {
                          const rect = targetEl.getBoundingClientRect();
                          if (rect.width <= 0) return;
                          const percent = Math.round(Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100)));
                          const distToStart = Math.abs(percent - videoTrim.start);
                          const distToEnd = Math.abs(percent - videoTrim.end);
                          if (distToStart < distToEnd) {
                            setVideoTrim(prev => ({ ...prev, start: Math.min(percent, prev.end - 5) }));
                          } else {
                            setVideoTrim(prev => ({ ...prev, end: Math.max(percent, prev.start + 5) }));
                          }
                        };
                        handleDrag(e.touches[0].clientX);
                        const onTouchMove = (moveEv: TouchEvent) => handleDrag(moveEv.touches[0].clientX);
                        const onTouchEnd = () => {
                          window.removeEventListener('touchmove', onTouchMove);
                          window.removeEventListener('touchend', onTouchEnd);
                        };
                        window.addEventListener('touchmove', onTouchMove);
                        window.addEventListener('touchend', onTouchEnd);
                      }}
                      className="relative w-full h-10 bg-black/80 rounded-xl border border-white/10 overflow-hidden flex items-center p-1 cursor-ew-resize select-none touch-none shadow-inner"
                    >
                      {/* Left Dimmed Boundary Track with Drag Handle */}
                      <div 
                        className="absolute top-0 bottom-0 left-0 bg-black/85 z-10 border-r-4 border-pink-500 rounded-l-xl flex items-center justify-end pr-0.5" 
                        style={{ width: `${videoTrim.start}%` }} 
                      >
                        <div className="w-1.5 h-6 bg-white rounded-full shadow-md" />
                      </div>

                      {/* Right Dimmed Boundary Track with Drag Handle */}
                      <div 
                        className="absolute top-0 bottom-0 right-0 bg-black/85 z-10 border-l-4 border-pink-500 rounded-r-xl flex items-center justify-start pl-0.5" 
                        style={{ width: `${100 - videoTrim.end}%` }} 
                      >
                        <div className="w-1.5 h-6 bg-white rounded-full shadow-md" />
                      </div>

                      {/* Active Selection Box */}
                      <div 
                        className="absolute top-0 bottom-0 border-t-2 border-b-2 border-pink-500 bg-pink-500/20 pointer-events-none z-0" 
                        style={{ left: `${videoTrim.start}%`, right: `${100 - videoTrim.end}%` }} 
                      />
                    </div>

                    {/* Start and End Percentage Controls */}
                    <div className="flex items-center gap-3">
                      <div className="flex-1 flex items-center gap-2 bg-white/5 border border-white/5 rounded-xl px-2.5 py-1">
                        <span className="text-[10px] text-zinc-400 font-bold uppercase">Start</span>
                        <input 
                          type="range" 
                          min={0} 
                          max={Math.max(0, videoTrim.end - 5)} 
                          value={videoTrim.start}
                          onChange={(e) => setVideoTrim(prev => ({ ...prev, start: Number(e.target.value) }))}
                          className="w-full accent-pink-500 h-1.5 bg-white/10 rounded-lg cursor-pointer" 
                        />
                        <span className="text-[10px] font-mono font-bold text-pink-400 w-8 text-right">{videoTrim.start}%</span>
                      </div>

                      <div className="flex-1 flex items-center gap-2 bg-white/5 border border-white/5 rounded-xl px-2.5 py-1">
                        <span className="text-[10px] text-zinc-400 font-bold uppercase">End</span>
                        <input 
                          type="range" 
                          min={Math.min(100, videoTrim.start + 5)} 
                          max={100} 
                          value={videoTrim.end}
                          onChange={(e) => setVideoTrim(prev => ({ ...prev, end: Number(e.target.value) }))}
                          className="w-full accent-pink-500 h-1.5 bg-white/10 rounded-lg cursor-pointer" 
                        />
                        <span className="text-[10px] font-mono font-bold text-pink-400 w-8 text-right">{videoTrim.end}%</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className={`flex items-center gap-2 backdrop-blur-xl rounded-2xl p-1.5 pl-3 shadow-xl transition-all relative ${
                  mediaCaption.trim().length > 0
                    ? 'bg-pink-600/10 border-2 border-pink-500/50 shadow-pink-500/20'
                    : 'bg-white/10 border border-white/10'
                }`}>
                  {/* Emoji Picker Button for Caption */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowMediaCaptionEmojiPicker(!showMediaCaptionEmojiPicker)}
                      className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-pink-400 hover:text-pink-300 transition-colors"
                      title="Add Emoji"
                    >
                      <Smile className="w-5 h-5" />
                    </button>

                    {showMediaCaptionEmojiPicker && (
                      <div className="absolute bottom-12 left-0 bg-[#1c1f26] border border-white/10 rounded-2xl p-2 shadow-2xl flex items-center gap-1.5 z-50 animate-in zoom-in-95 duration-150">
                        {['😊', '❤️', '🔥', '👍', '😂', '🎉', '✨', '😍'].map(emoji => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                              setMediaCaption(prev => prev + emoji);
                              setShowMediaCaptionEmojiPicker(false);
                            }}
                            className="w-7 h-7 hover:scale-125 transition-transform flex items-center justify-center text-base"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <input
                    type="text"
                    value={mediaCaption}
                    onChange={(e) => setMediaCaption(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendCapturedMedia()}
                    placeholder="Add a caption..."
                    className="flex-1 bg-transparent border-none focus:outline-none focus:ring-0 text-sm text-zinc-100 placeholder-zinc-400"
                  />
                  {/* WhatsApp View Once Toggle Button */}
                  <button
                    type="button"
                    onClick={() => setIsMediaViewOnce(!isMediaViewOnce)}
                    className={`p-2 rounded-xl border flex items-center justify-center transition-all shrink-0 ${
                      isMediaViewOnce 
                        ? 'bg-pink-600/30 border-pink-500 text-pink-400 shadow-lg shadow-pink-600/40 scale-105' 
                        : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                    title={isMediaViewOnce ? `${capturedMedia.type === 'video' ? 'Video' : 'Photo'} set to view once` : "Set to view once"}
                  >
                    <ViewOnceIcon className="w-5 h-5" active={isMediaViewOnce} />
                  </button>

                  {/* Send to Chat Button */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!capturedMedia) return;
                      const targetUrl = (capturedMedia.blob && capturedMedia.blob.size > 0) ? URL.createObjectURL(capturedMedia.blob) : capturedMedia.url;
                      setMediaToSendToChat({ url: targetUrl, type: capturedMedia.type, caption: mediaCaption });
                      setSendToChatSelectedIds([]);
                      setSendToChatSearchQuery('');
                      setShowSendToChatModal(true);
                    }}
                    className="p-2 rounded-xl bg-blue-600/30 hover:bg-blue-600 border border-blue-500/40 text-blue-300 hover:text-white flex items-center justify-center transition-all shrink-0"
                    title="Send to a specific friend or chat"
                  >
                    <Forward className="w-4.5 h-4.5" />
                  </button>

                  <button
                    type="button"
                    onClick={sendCapturedMedia}
                    className="w-10 h-10 rounded-xl bg-pink-600 hover:bg-pink-700 text-white flex items-center justify-center transition-all shadow-lg shadow-pink-600/30 active:scale-95 shrink-0"
                    title="Send to chat"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center py-2">
                {cameraMode === 'photo' ? (
                  <button
                    type="button"
                    onClick={takePhoto}
                    className="w-16 h-16 rounded-full border-4 border-white bg-pink-600 hover:bg-pink-700 flex items-center justify-center text-white transition-all shadow-xl shadow-pink-600/40 active:scale-90"
                    title="Take Photo"
                  >
                    <Camera className="w-6 h-6" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={toggleCameraVideoRecording}
                    className={`w-16 h-16 rounded-full border-4 border-white flex items-center justify-center transition-all shadow-xl active:scale-90 ${
                      isRecordingVideo ? 'bg-red-600 shadow-red-600/40' : 'bg-pink-600 shadow-pink-600/40'
                    }`}
                    title={isRecordingVideo ? "Stop Video Recording" : "Start Video Recording"}
                  >
                    {isRecordingVideo ? (
                      <Square className="w-6 h-6 text-white fill-current" />
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-white" />
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}



      {/* WhatsApp Style Delete Prompt Modal */}
      {showDeletePrompt && (
        <div 
          onClick={() => { setShowDeletePrompt(false); setSelectedMessages([]); }}
          className="fixed inset-0 z-[100005] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150 select-none"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#1c1f26] border border-white/10 rounded-3xl w-full max-w-xs p-5 shadow-2xl flex flex-col gap-3 text-center"
          >
            <h3 className="text-sm font-bold text-white">
              Delete {selectedMessages.length > 1 ? `${selectedMessages.length} Messages` : 'Message'}?
            </h3>
            <p className="text-xs text-zinc-400">
              Choose whether to delete {selectedMessages.length > 1 ? 'these messages' : 'this message'} for everyone or just yourself.
            </p>

            <div className="flex flex-col gap-2 pt-2">
              {selectedMessages.length > 0 && selectedMessages.every(m => !m.isDeleted && m.senderId === user.uid) && (
                <button
                  onClick={() => handleDeleteMessageForEveryone(selectedMessages)}
                  className="w-full py-2.5 rounded-2xl bg-red-600/90 text-white font-bold text-xs hover:bg-red-600 transition-all shadow-lg shadow-red-600/20 active:scale-95"
                >
                  Delete for everyone
                </button>
              )}
              <button
                onClick={() => handleDeleteMessageForMe(selectedMessages)}
                className="w-full py-2.5 rounded-2xl bg-white/10 border border-white/10 text-white font-bold text-xs hover:bg-white/20 transition-all active:scale-95"
              >
                Delete for me
              </button>
              <button
                onClick={() => { setShowDeletePrompt(false); setSelectedMessages([]); }}
                className="w-full py-2 rounded-2xl text-zinc-400 font-bold text-xs hover:text-white transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Message Reactions Details Modal */}
      {showReactionsModal && (
        <div 
          onClick={() => setShowReactionsModal(null)}
          className="fixed inset-0 z-[160] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150 select-none"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#1c1f26] border border-white/10 rounded-3xl w-full max-w-sm p-4 shadow-2xl flex flex-col gap-3"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <h3 className="text-sm font-bold text-white">Reactions</h3>
              <button onClick={() => setShowReactionsModal(null)} className="text-zinc-400 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto no-scrollbar">
              {Object.entries(showReactionsModal.reactions || {}).map(([rUserId, rEmoji]: [string, any]) => {
                const isCurrentUser = rUserId === user.uid;
                const friendObj = friends.find(f => f.id === rUserId);
                return (
                  <div key={rUserId} className="flex items-center justify-between p-2.5 rounded-2xl bg-white/5 border border-white/5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img 
                        src={friendObj?.profileUrl || (isCurrentUser ? currentUserProfile?.photoURL : null) || `https://api.dicebear.com/7.x/bottts/svg?seed=${rUserId}`} 
                        className="w-8 h-8 rounded-full object-cover" 
                      />
                      <div className="min-w-0 text-left">
                        <p className="text-xs font-bold text-zinc-200 truncate">
                          {isCurrentUser ? 'You' : (friendObj?.name || 'User')}
                        </p>
                        {isCurrentUser && (
                          <p className="text-[10px] text-pink-400 font-medium">Click to remove</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{rEmoji}</span>
                      {isCurrentUser && (
                        <button
                          onClick={() => {
                            handleToggleReaction(showReactionsModal, 'REMOVE');
                            setShowReactionsModal(null);
                          }}
                          className="p-1 px-2.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs font-bold transition-all"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Message Info Sheet Modal */}
      {showMessageInfoModal && selectedMessageForAction && (
        <div 
          onClick={() => { setShowMessageInfoModal(false); setSelectedMessageForAction(null); }}
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150 select-none"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#1c1f26] border border-white/10 rounded-3xl w-full max-w-md p-5 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-pink-500" />
                <h3 className="text-sm font-bold text-white">Message Info</h3>
              </div>
              <button onClick={() => { setShowMessageInfoModal(false); setSelectedMessageForAction(null); }} className="p-1 text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Message Preview */}
            <div className="p-3 rounded-2xl bg-white/5 border border-white/5 text-xs text-zinc-200">
              <p className="font-bold text-pink-400 text-[11px] mb-1">{selectedMessageForAction.senderName || 'You'}</p>
              <p>{selectedMessageForAction.content}</p>
            </div>

            {/* Delivered & Read Receipts Details */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-white/5">
                <div className="flex items-center gap-2">
                  <CheckCheck className="w-4 h-4 text-pink-500" />
                  <span className="font-semibold text-zinc-200">Read</span>
                </div>
                <span className="text-zinc-400 text-[11px]">
                  {selectedMessageForAction.readBy?.length > 1 ? 'Read by recipient' : 'Not read yet'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-white/5">
                <div className="flex items-center gap-2">
                  <CheckCheck className="w-4 h-4 text-zinc-400" />
                  <span className="font-semibold text-zinc-200">Delivered</span>
                </div>
                <span className="text-zinc-400 text-[11px]">
                  {selectedMessageForAction.timestamp ? new Date(selectedMessageForAction.timestamp).toLocaleString() : 'Delivered'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Style Forward Modal */}
      {forwardMessage && (
        <div 
          onClick={() => { setForwardMessage(null); setSelectedForwardChatIds([]); }}
          className="fixed inset-0 z-[100002] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-200 select-none"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#181a20] border border-white/10 rounded-3xl w-full max-w-md p-5 shadow-2xl flex flex-col max-h-[80vh]"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Forward className="w-5 h-5 text-pink-500" />
                <h3 className="text-base font-bold text-white">Forward Message</h3>
              </div>
              <button 
                onClick={() => { setForwardMessage(null); setSelectedForwardChatIds([]); }}
                className="p-1 rounded-full text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-3 relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search chats..."
                value={forwardSearchQuery}
                onChange={(e) => setForwardSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
              />
            </div>

            {/* List of eligible chats & friends */}
            <div className="flex-1 overflow-y-auto space-y-1 my-2 pr-1 custom-scrollbar">
              {chats.filter(c => {
                const canForwardTo = c.type === 'private' || c.type === 'group' || (c.type === 'community' && (c.admins?.includes(user.uid) || c.createdBy === user.uid || c.members?.includes(user.uid)));
                return canForwardTo && c.name.toLowerCase().includes(forwardSearchQuery.toLowerCase());
              }).map(chat => {
                const isSelected = selectedForwardChatIds.includes(chat.id);
                return (
                  <button
                    key={chat.id}
                    onClick={() => {
                      setSelectedForwardChatIds(prev => 
                        isSelected ? prev.filter(id => id !== chat.id) : [...prev, chat.id]
                      );
                    }}
                    className={`w-full p-3 rounded-2xl flex items-center justify-between transition-all border ${
                      isSelected ? 'bg-pink-600/10 border-pink-500/30' : 'bg-white/5 border-transparent hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img 
                        src={chat.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${chat.id}`} 
                        alt={chat.name} 
                        className="w-9 h-9 rounded-full object-cover border border-white/5" 
                      />
                      <div className="text-left min-w-0">
                        <p className="text-xs font-bold text-zinc-200 truncate">{chat.name}</p>
                        <p className="text-[10px] text-zinc-500 capitalize">{chat.type}</p>
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                      isSelected ? 'bg-pink-600 border-pink-600 text-white' : 'border-white/20'
                    }`}>
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}

              {/* Friends without an active chat document */}
              {friends.filter(f => !chats.some(c => c.type === 'private' && c.members?.includes(f.id)))
                .filter(f => (f.name || f.nickname || '').toLowerCase().includes(forwardSearchQuery.toLowerCase()))
                .map(friend => {
                  return (
                    <button
                      key={friend.id}
                      onClick={async () => {
                        try {
                          let existingChat = chats.find(c => c.type === 'private' && c.members?.includes(friend.id));
                          if (!existingChat) {
                            const docRef = await addDoc(collection(db, "chats"), {
                              type: 'private',
                              members: [user.uid, friend.id],
                              lastMessage: 'Started chat',
                              updatedAt: serverTimestamp()
                            });
                            setSelectedForwardChatIds(prev => [...prev, docRef.id]);
                          } else {
                            setSelectedForwardChatIds(prev => 
                              prev.includes(existingChat!.id) ? prev.filter(id => id !== existingChat!.id) : [...prev, existingChat!.id]
                            );
                          }
                        } catch (e) {
                          console.error("Error creating chat for forward:", e);
                        }
                      }}
                      className="w-full p-3 rounded-2xl flex items-center justify-between transition-all border bg-white/5 border-transparent hover:bg-white/10"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img 
                          src={friend.profileUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${friend.id}`} 
                          alt={friend.name} 
                          className="w-9 h-9 rounded-full object-cover border border-white/5" 
                        />
                        <div className="text-left min-w-0">
                          <p className="text-xs font-bold text-zinc-200 truncate">{friend.name || friend.nickname}</p>
                          <p className="text-[10px] text-pink-400 font-semibold">Select & Send</p>
                        </div>
                      </div>
                      <div className="w-5 h-5 rounded-full border border-white/20 flex items-center justify-center">
                        <Plus className="w-3.5 h-3.5 text-zinc-400" />
                      </div>
                    </button>
                  );
                })
              }
            </div>

            {/* Forward Submit Button */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-between">
              <span className="text-xs text-zinc-400 font-semibold">
                {selectedForwardChatIds.length} selected
              </span>
              <button
                disabled={selectedForwardChatIds.length === 0}
                onClick={() => handleForwardMessage(selectedForwardChatIds)}
                className="px-5 py-2.5 rounded-full bg-pink-600 hover:bg-pink-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-pink-600/20 active:scale-95 transition-all"
              >
                <Forward className="w-4 h-4" />
                <span>Forward</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen WhatsApp Media Viewer Modal */}
      {fullscreenMedia && (
        <FullscreenViewer 
          media={fullscreenMedia} 
          messages={messages}
          user={user}
          onClose={() => {
            setFullscreenMedia(null);
            setSelectedMessageForAction(null);
          }} 
          onReply={(msg) => { 
            setReplyToMessage(msg); 
            setFullscreenMedia(null); 
            setShowMediaGalleryModal(false);
            setTimeout(() => {
              messageInputRef.current?.focus();
            }, 100);
          }}
          onForward={(msg) => { 
            setForwardMessage(msg); 
            setShowForwardModal(true); 
            setFullscreenMedia(null); 
            setShowMediaGalleryModal(false);
          }}
          onDelete={(msg) => { 
            setSelectedMessages([msg]); 
            setShowDeletePrompt(true); 
            setFullscreenMedia(null); 
            setShowMediaGalleryModal(false);
          }}
          onShowInChat={(msgId) => { 
            setShowMediaGalleryModal(false);
            setFullscreenMedia(null); 
            setSelectedMessageForAction(null); 
            handleScrollToMessage(msgId); 
          }}
          onReaction={(msg, emoji) => { handleToggleReaction(msg, emoji); }}
          onShowAllMedia={() => { 
            setFullscreenMedia(null); 
            setShowMediaGalleryModal(true); 
          }}
          onEditMedia={(url, caption) => {
            setEditingImageUrl(url);
            setImageRotation(0);
            setImageFitMode('contain');
            setImageFilter('none');
            setEditorText('');
            setEditorFont('sans');
            setEditorColor('#ffffff');
            setEditorTextPos({ x: 50, y: 50 });
            setEditorTextScale(1);
            setShowTextInput(false);
            setIsPenActive(false);
            setPenColor('#ec4899');
            setPenSize(8);
            setIsEditorViewOnce(false);
            setEditorHistory([]);
            setHistoryIndex(-1);
            drawingStrokesRef.current = [];
            currentStrokeRef.current = [];
            setShowImageEditorModal(true);
            setFullscreenMedia(null);
            setShowMediaGalleryModal(false);
          }}
        />
      )}

      {/* WhatsApp View Once Voice Note Preview Overlay Modal */}
      {viewOnceAudioModal && (
        <ViewOnceAudioModal
          media={viewOnceAudioModal}
          onClose={() => {
            const msg = viewOnceAudioModal.message;
            if (msg && selectedChat) {
              handleMarkViewOnceOpened(msg);
            }
            setViewOnceAudioModal(null);
          }}
        />
      )}

      {/* Confirmation Modal for Removing Member */}
      {memberToRemove && selectedChat && (
        <div 
          onClick={() => setMemberToRemove(null)}
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="font-bold text-base text-zinc-100">
                Remove {memberToRemove.name}?
              </h3>
              <p className="text-xs text-zinc-400">
                They will be removed from <span className="font-bold text-zinc-200">{selectedChat.name}</span> and won't be able to send or receive messages in this group.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMemberToRemove(null)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-zinc-300 font-bold border border-white/5 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRemoveMember}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-xs text-white font-bold shadow-lg shadow-red-600/20 transition-all"
              >
                Remove Member
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Promoting or Demoting Admin */}
      {adminActionModal && selectedChat && (
        <div 
          onClick={() => setAdminActionModal(null)}
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 text-center"
          >
            <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto ${
              adminActionModal.type === 'promote' 
                ? 'bg-pink-500/10 border border-pink-500/20 text-pink-400' 
                : 'bg-zinc-800 border border-white/10 text-zinc-300'
            }`}>
              <Shield className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="font-bold text-base text-zinc-100">
                {adminActionModal.type === 'promote' ? `Make ${adminActionModal.memberName} an Admin?` : `Dismiss ${adminActionModal.memberName} as Admin?`}
              </h3>
              <p className="text-xs text-zinc-400">
                {adminActionModal.type === 'promote' 
                  ? `As an admin, ${adminActionModal.memberName} will be able to edit group info, add or remove members, and lock messaging.`
                  : `${adminActionModal.memberName} will no longer be an admin in ${selectedChat.name}.`}
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdminActionModal(null)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-zinc-300 font-bold border border-white/5 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAdminAction}
                className={`flex-1 py-2.5 rounded-xl text-xs text-white font-bold shadow-lg transition-all ${
                  adminActionModal.type === 'promote'
                    ? 'bg-pink-600 hover:bg-pink-700 shadow-pink-600/20'
                    : 'bg-zinc-700 hover:bg-zinc-600 shadow-black/20'
                }`}
              >
                {adminActionModal.type === 'promote' ? 'Make Admin' : 'Dismiss Admin'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Confirmation Modal for Deleting Group or Community */}
      {showDeleteGroupPrompt && selectedChat && isUserAdmin && (
        <div 
          onClick={() => setShowDeleteGroupPrompt(false)}
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="font-bold text-base text-zinc-100">
                Delete {selectedChat.name}?
              </h3>
              <p className="text-xs text-zinc-400">
                This action cannot be undone. All messages and media in this <span className="font-bold text-zinc-200">{selectedChat.type}</span> will be permanently deleted for all members.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteGroupPrompt(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-zinc-300 font-bold border border-white/5 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteGroupOrCommunity}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-xs text-white font-bold shadow-lg shadow-red-600/20 transition-all"
              >
                Delete {selectedChat.type === 'group' ? 'Group' : 'Community'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Chat Theme & Wallpaper Selector Modal */}
      {showThemeModal && (
        <div 
          onClick={() => setShowThemeModal(false)}
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-3xl w-full max-w-lg p-5 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 relative max-h-[85vh] flex flex-col"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center">
                  <Palette className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-zinc-100">Chat Theme & Wallpaper</h3>
                  <p className="text-xs text-zinc-400">Select your preferred chat style (Dark Cyber default)</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowThemeModal(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar grid grid-cols-1 sm:grid-cols-2 gap-3 p-1">
              {CHAT_THEMES.map((t) => {
                const isSelected = selectedThemeId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => changeTheme(t.id)}
                    className={`p-3 rounded-2xl border text-left flex flex-col gap-2.5 transition-all relative group cursor-pointer ${
                      isSelected 
                        ? 'border-pink-500 bg-pink-500/10 ring-2 ring-pink-500/30 shadow-lg shadow-pink-500/10' 
                        : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-zinc-100">{t.name}</span>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-pink-600 text-white flex items-center justify-center text-[10px] font-bold">
                          ✓
                        </span>
                      )}
                    </div>

                    {/* Theme Live Mini Chat Preview */}
                    <div className={`w-full h-24 rounded-xl p-2.5 ${t.bgClass} flex flex-col justify-between overflow-hidden border border-white/10 shadow-inner`}>
                      {/* Received Bubble Preview */}
                      <div className={`max-w-[80%] px-2.5 py-1 rounded-xl text-[10px] ${t.receivedBubbleClass} self-start shadow-sm`}>
                        Hey! How do you like this theme?
                      </div>

                      {/* Sent Bubble Preview */}
                      <div className={`max-w-[80%] px-2.5 py-1 rounded-xl text-[10px] ${t.sentBubbleClass} self-end font-medium shadow-sm`}>
                        Looks so dope! 🔥
                      </div>
                    </div>

                    <p className="text-[10px] text-zinc-400 leading-tight">
                      {t.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={() => setShowThemeModal(false)}
                className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shadow-lg shadow-pink-600/20 transition-all active:scale-95"
              >
                Done & Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Info Modal */}
      {showSettingsModal && (
        <div 
          onClick={() => setShowSettingsModal(false)}
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 relative max-h-[85vh] flex flex-col"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-zinc-100">Settings</h3>
                  <p className="text-xs text-zinc-400">Manage account, privacy, and preferences</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 p-1 text-xs">
              {/* 1. Account */}
              <div 
                onClick={() => {
                  setShowSettingsModal(false);
                  if (onUserClick) onUserClick(user.uid);
                }}
                className="p-3 bg-white/5 border border-white/5 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-white/10 transition-colors"
              >
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-zinc-200">Account</p>
                  <p className="text-[10px] text-zinc-400">View and edit your profile info</p>
                </div>
                <span className="text-[10px] font-bold text-blue-400 uppercase">View ›</span>
              </div>

              {/* 2. Privacy */}
              <div 
                onClick={() => {
                  setShowSettingsModal(false);
                  setShowPrivacyModal(true);
                }}
                className="p-3 bg-white/5 border border-white/5 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-white/10 transition-colors"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                  <Eye className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-zinc-200">Privacy</p>
                  <p className="text-[10px] text-zinc-400">Last seen, online status, profile photo visibility</p>
                </div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase">Manage ›</span>
              </div>

              {/* 3. Chat Themes & Wallpaper */}
              <div 
                onClick={() => {
                  setShowSettingsModal(false);
                  setShowThemeModal(true);
                }}
                className="p-3 bg-white/5 border border-white/5 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-white/10 transition-colors"
              >
                <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center shrink-0">
                  <Palette className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-zinc-200">Chat Themes & Wallpaper</p>
                  <p className="text-[10px] text-zinc-400">Select chat background colors, gradients, and bubble styles</p>
                </div>
                <span className="text-[10px] font-bold text-pink-400 uppercase">Change ›</span>
              </div>

              {/* 4. Help (Contact Us through Mail) */}
              <div 
                onClick={() => {
                  window.open("mailto:support@studentpreneur.com?subject=StudentPreneur%20Support%20Request", "_blank");
                  toast.success("Opening mail client...");
                }}
                className="p-3 bg-white/5 border border-white/5 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-white/10 transition-colors"
              >
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-zinc-200">Help & Support</p>
                  <p className="text-[10px] text-zinc-400">Contact us through email for assistance</p>
                </div>
                <span className="text-[10px] font-bold text-amber-400 uppercase">Mail ›</span>
              </div>

              {/* 5. Suggestions (Sends to WhatsApp) */}
              <div 
                onClick={() => {
                  setShowSettingsModal(false);
                  setShowSuggestionsModal(true);
                }}
                className="p-3 bg-white/5 border border-white/5 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-white/10 transition-colors"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                  <Lightbulb className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-zinc-200">Suggestions</p>
                  <p className="text-[10px] text-zinc-400">Send feature requests straight to our WhatsApp</p>
                </div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase">Send ›</span>
              </div>

              {/* 6. Invite a Friend */}
              <div 
                onClick={async () => {
                  const inviteText = `Join me on StudentPreneur! The ultimate platform for students and entrepreneurs. Check it out here: ${window.location.origin}`;
                  if (navigator.share) {
                    try {
                      await navigator.share({
                        title: 'Join StudentPreneur',
                        text: inviteText,
                        url: window.location.origin
                      });
                      toast.success("Invite shared!");
                    } catch (e) {
                      navigator.clipboard.writeText(inviteText);
                      toast.success("Invite link copied to clipboard!");
                    }
                  } else {
                    navigator.clipboard.writeText(inviteText);
                    toast.success("Invite link copied to clipboard!");
                  }
                }}
                className="p-3 bg-white/5 border border-white/5 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-white/10 transition-colors"
              >
                <div className="w-8 h-8 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center shrink-0">
                  <Share2 className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-zinc-200">Invite a Friend</p>
                  <p className="text-[10px] text-zinc-400">Share StudentPreneur to other social platforms</p>
                </div>
                <span className="text-[10px] font-bold text-cyan-400 uppercase">Share ›</span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shadow-lg shadow-pink-600/20 transition-all active:scale-95"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Privacy Settings Modal */}
      {showPrivacyModal && (
        <div 
          onClick={() => setShowPrivacyModal(false)}
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 relative max-h-[88vh] flex flex-col"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-zinc-100">Privacy Settings</h3>
                  <p className="text-xs text-zinc-400">Control who sees your personal info</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowPrivacyModal(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar space-y-4 p-1 text-xs">
              {/* 1. Last Seen & Online */}
              <div className="bg-white/5 border border-white/5 rounded-2xl p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-zinc-200">Last Seen & Online</span>
                  <span className="text-[10px] text-emerald-400 font-semibold uppercase">{privacySettings.lastSeen.replace('_', ' ')}</span>
                </div>

                <div className="space-y-2 pt-1">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Who can see my Last Seen</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'everyone', label: 'Everyone' },
                      { id: 'friends', label: 'My Friends' },
                      { id: 'nobody', label: 'Nobody' }
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updatePrivacySetting('lastSeen', opt.id)}
                        className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all ${
                          privacySettings.lastSeen === opt.id
                            ? 'bg-emerald-600 border-emerald-500 text-white shadow-md shadow-emerald-600/30'
                            : 'bg-white/5 border-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-white/5">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Who can see when I'm Online</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'everyone', label: 'Everyone' },
                      { id: 'same_as_last_seen', label: 'Same as Last Seen' }
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updatePrivacySetting('onlineStatus', opt.id)}
                        className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all ${
                          privacySettings.onlineStatus === opt.id
                            ? 'bg-emerald-600 border-emerald-500 text-white shadow-md shadow-emerald-600/30'
                            : 'bg-white/5 border-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 2. Profile Photo Visibility */}
              <div className="bg-white/5 border border-white/5 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-zinc-200">Profile Photo</span>
                  <span className="text-[10px] text-emerald-400 font-semibold uppercase">{privacySettings.profilePhoto.replace(/_/g, ' ')}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'everyone', label: 'Everyone' },
                    { id: 'friends', label: 'My Friends' },
                    { id: 'nobody', label: 'Nobody' }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePrivacySetting('profilePhoto', opt.id)}
                      className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all ${
                        privacySettings.profilePhoto === opt.id
                          ? 'bg-emerald-600 border-emerald-500 text-white shadow-md shadow-emerald-600/30'
                          : 'bg-white/5 border-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. About Visibility */}
              <div className="bg-white/5 border border-white/5 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-zinc-200">About</span>
                  <span className="text-[10px] text-emerald-400 font-semibold uppercase">{privacySettings.about.replace(/_/g, ' ')}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'everyone', label: 'Everyone' },
                    { id: 'friends', label: 'My Friends' },
                    { id: 'nobody', label: 'Nobody' }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePrivacySetting('about', opt.id)}
                      className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all ${
                        privacySettings.about === opt.id
                          ? 'bg-emerald-600 border-emerald-500 text-white shadow-md shadow-emerald-600/30'
                          : 'bg-white/5 border-white/5 text-zinc-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Read Receipts */}
              <div className="bg-white/5 border border-white/5 rounded-2xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-zinc-200">Read Receipts</p>
                    <p className="text-[10px] text-zinc-400 mt-0.5 leading-relaxed">
                      If turned off, you won't send or receive Read Receipts. Read receipts are always sent for group chats.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updatePrivacySetting('readReceipts', !privacySettings.readReceipts)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-all shrink-0 ml-3 ${
                      privacySettings.readReceipts ? 'bg-emerald-600' : 'bg-zinc-700'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white shadow-md transition-all transform ${
                      privacySettings.readReceipts ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowPrivacyModal(false)}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 transition-all active:scale-95"
              >
                Done & Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Suggestions Modal (Sends directly to WhatsApp) */}
      {showSuggestionsModal && (
        <div 
          onClick={() => setShowSuggestionsModal(false)}
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 relative"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Lightbulb className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-zinc-100">Send Suggestion</h3>
                  <p className="text-xs text-zinc-400">Sends directly to our WhatsApp</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowSuggestionsModal(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-zinc-300">Your Suggestion or Feature Request</label>
              <textarea
                rows={4}
                value={suggestionText}
                onChange={(e) => setSuggestionText(e.target.value)}
                placeholder="Type your suggestion or feature idea here..."
                className="w-full bg-black/40 border border-white/10 rounded-2xl p-3 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-emerald-500/50 resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowSuggestionsModal(false)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-zinc-300 border border-white/5 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!suggestionText.trim()) {
                    toast.error("Please enter your suggestion first.");
                    return;
                  }
                  const nowStr = new Date().toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                  const senderName = currentUserProfile?.name || user.displayName || user.name || 'StudentPreneur User';
                  const senderContact = user.email || user.phoneNumber || user.uid;

                  const messageStr = `*STUDENTPRENEUR APP FEEDBACK*\n\n*From:* ${senderName}\n*Account:* ${senderContact}\n*Date:* ${nowStr}\n\n*SUGGESTION:*\n"${suggestionText.trim()}"\n\n-- Sent via StudentPreneur App --`;
                  const whatsappUrl = `https://wa.me/2348060593953?text=${encodeURIComponent(messageStr)}`;
                  window.open(whatsappUrl, '_blank');
                  setSuggestionText('');
                  setShowSuggestionsModal(false);
                }}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 transition-all active:scale-95 flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send via WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Bug Modal */}
      {showReportBugModal && (
        <div 
          onClick={() => setShowReportBugModal(false)}
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 relative"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-zinc-100">Report a Bug</h3>
                  <p className="text-xs text-zinc-400">Help us improve your chat experience</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowReportBugModal(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-zinc-300">Description of Issue</label>
              <textarea
                rows={4}
                value={bugReportText}
                onChange={(e) => setBugReportText(e.target.value)}
                placeholder="Describe what happened or what isn't working..."
                className="w-full bg-black/40 border border-white/10 rounded-2xl p-3 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-amber-500/50 resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowReportBugModal(false)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-zinc-300 border border-white/5 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!bugReportText.trim()) {
                    toast.error("Please describe the bug first.");
                    return;
                  }
                  toast.success("Bug report submitted! Thank you for your feedback.");
                  setBugReportText('');
                  setShowReportBugModal(false);
                }}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-lg shadow-amber-600/20 transition-all active:scale-95"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Disappearing Messages Modal */}
      {Boolean(showDisappearingMessagesModal) && (
        <div 
          onClick={() => setShowDisappearingMessagesModal(false)}
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-3xl w-full max-w-sm p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 relative"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 flex items-center justify-center">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-zinc-100">Disappearing Messages</h3>
                  <p className="text-[10px] text-zinc-400">Set message auto-deletion timer</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowDisappearingMessagesModal(false)} 
                className="p-1 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              For more privacy and storage, new messages will disappear from this chat for everyone after the selected duration.
            </p>

            {/* Permission warning for non-admin in group */}
            {selectedChat?.type !== 'private' && !isUserAdmin && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] font-medium flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" />
                <span>Only admins can change this setting in this group.</span>
              </div>
            )}

            {/* Timer Options List */}
            <div className="space-y-2">
              {[
                { id: '24h', label: '24 Hours', desc: 'Disappear after 24 hours' },
                { id: '7d', label: '7 Days', desc: 'Disappear after 7 days' },
                { id: '90d', label: '90 Days', desc: 'Disappear after 90 days' },
                { id: 'off', label: 'Off', desc: 'Messages will not disappear' }
              ].map((opt) => {
                const currentTimer = selectedChat?.disappearingTimer || 'off';
                const isSelected = currentTimer === opt.id;
                const isDisabled = selectedChat?.type !== 'private' && !isUserAdmin;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isDisabled}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSetDisappearingMessages(opt.id as any);
                    }}
                    className={`w-full p-3 rounded-2xl border flex items-center justify-between text-left transition-all ${
                      isSelected 
                        ? 'bg-pink-600/15 border-pink-500 text-white shadow-lg shadow-pink-600/10' 
                        : 'bg-white/5 border-white/5 text-zinc-300 hover:bg-white/10'
                    } ${isDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-[0.99]'}`}
                  >
                    <div>
                      <p className="text-xs font-bold">{opt.label}</p>
                      <p className="text-[10px] text-zinc-400">{opt.desc}</p>
                    </div>
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                      isSelected ? 'border-pink-500 bg-pink-600 text-white' : 'border-zinc-600 bg-zinc-800'
                    }`}>
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Clearing Chat */}
      {Boolean(showClearChatPrompt) && selectedChat && (
        <div 
          onClick={() => setShowClearChatPrompt(false)}
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="font-bold text-base text-zinc-100">
                Clear this chat?
              </h3>
              <p className="text-xs text-zinc-400">
                All messages in <span className="font-bold text-zinc-200">{selectedChat.name}</span> will be permanently deleted from storage and cleared from your view.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowClearChatPrompt(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-zinc-300 font-bold border border-white/5 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearChat}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-xs text-white font-bold shadow-lg shadow-red-600/20 transition-all"
              >
                Clear Chat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Exiting Group / Community */}
      {Boolean(showExitGroupPrompt) && selectedChat && (
        <div 
          onClick={() => setShowExitGroupPrompt(false)}
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto">
              <LogOut className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="font-bold text-base text-zinc-100">
                Exit {selectedChat.type === 'group' ? 'Group' : 'Community'}?
              </h3>
              <p className="text-xs text-zinc-400">
                You will be removed from <span className="font-bold text-zinc-200">{selectedChat.name}</span> and won't be able to send or receive messages in this {selectedChat.type === 'group' ? 'group' : 'community'}.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowExitGroupPrompt(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-zinc-300 font-bold border border-white/5 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExitGroup}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-xs text-white font-bold shadow-lg shadow-red-600/20 transition-all"
              >
                Exit {selectedChat.type === 'group' ? 'Group' : 'Community'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Blocking User */}
      {Boolean(showBlockUserPrompt) && selectedChat && (
        <div 
          onClick={() => setShowBlockUserPrompt(false)}
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mx-auto">
              <Ban className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="font-bold text-base text-zinc-100">
                Block {selectedChat.otherUser?.name || selectedChat.name}?
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Blocked contacts will no longer be able to message you, and you will not be able to message them until you unblock them.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowBlockUserPrompt(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-zinc-300 font-bold border border-white/5 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBlockUser}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-xs text-white font-bold shadow-lg shadow-red-600/20 transition-all"
              >
                Block
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Unblocking User */}
      {Boolean(showUnblockUserPrompt) && selectedChat && (
        <div 
          onClick={() => setShowUnblockUserPrompt(false)}
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#16191f] border border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 text-center"
          >
            <div className="w-12 h-12 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center mx-auto">
              <Ban className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="font-bold text-base text-zinc-100">
                Unblock {selectedChat.otherUser?.name || selectedChat.name}?
              </h3>
              <p className="text-xs text-zinc-400">
                You will be able to send and receive messages with this contact again.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowUnblockUserPrompt(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-zinc-300 font-bold border border-white/5 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUnblockUser}
                className="flex-1 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-xs text-white font-bold shadow-lg shadow-pink-600/20 transition-all"
              >
                Unblock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Style Media, Links & Docs Modal */}
      {Boolean(showMediaGalleryModal) && selectedChat && (
        <div 
          onClick={() => setShowMediaGalleryModal(false)}
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          {(() => {
            const chatMediaMessages = messages.filter(m => (m.mediaType === 'image' || m.mediaType === 'video') && !m.isViewOnce && !m.isDeleted);
            const chatDocsMessages = messages.filter(m => m.mediaType === 'file' && !m.isDeleted);
            const chatLinksMessages = messages.filter(m => m.content && !m.isDeleted && /https?:\/\/[^\s]+/.test(m.content));

            return (
              <div 
                onClick={(e) => e.stopPropagation()}
                className="bg-[#14161c] border border-white/10 rounded-3xl w-full max-w-2xl h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 relative"
              >
                {/* Modal Header */}
                <div className="p-4 border-b border-white/10 bg-white/5 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-zinc-100">Media, Links & Docs</h3>
                      <p className="text-xs text-zinc-400">
                        {chatMediaMessages.length} Media • {chatDocsMessages.length} Docs • {chatLinksMessages.length} Links
                      </p>
                    </div>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setShowMediaGalleryModal(false)} 
                    className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Tabs Bar */}
                <div className="flex border-b border-white/10 bg-white/5 px-4 shrink-0 text-xs font-bold">
                  {[
                    { id: 'media', label: `Media (${chatMediaMessages.length})` },
                    { id: 'docs', label: `Docs (${chatDocsMessages.length})` },
                    { id: 'links', label: `Links (${chatLinksMessages.length})` }
                  ].map((tab) => {
                    const isActive = mediaGalleryTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setMediaGalleryTab(tab.id as any)}
                        className={`py-3 px-4 border-b-2 transition-all ${
                          isActive 
                            ? 'border-pink-500 text-pink-400 bg-pink-500/10' 
                            : 'border-transparent text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Content Container */}
                <div className="flex-1 overflow-y-auto p-4 no-scrollbar">
                  {/* TAB 1: MEDIA (PHOTOS & VIDEOS) */}
                  {mediaGalleryTab === 'media' && (
                    chatMediaMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-zinc-500 py-16 gap-2">
                        <ImageIcon className="w-12 h-12 opacity-30 text-purple-400" />
                        <p className="text-xs">No media shared in this chat yet</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        {chatMediaMessages.map((msg) => (
                          <div 
                            key={msg.id}
                            onClick={() => {
                              setFullscreenMedia({ url: msg.mediaUrl, type: msg.mediaType, caption: msg.content, message: msg });
                            }}
                            className="aspect-square rounded-2xl overflow-hidden relative group cursor-pointer border border-white/5 bg-zinc-900 shadow-md"
                          >
                            {msg.mediaType === 'image' ? (
                              <img src={msg.mediaUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" />
                            ) : (
                              <div className="w-full h-full relative">
                                <video src={msg.mediaUrl} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                                  <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                                    <Play className="w-4 h-4 fill-current ml-0.5" />
                                  </div>
                                </div>
                              </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2 flex items-end">
                              <p className="text-[10px] text-white truncate font-medium">{formatWhatsAppDateHeader(msg.timestamp)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  )}

                  {/* TAB 2: DOCS (FILES & PDFS) */}
                  {mediaGalleryTab === 'docs' && (
                    chatDocsMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-zinc-500 py-16 gap-2">
                        <FileIcon className="w-12 h-12 opacity-30 text-orange-400" />
                        <p className="text-xs">No documents shared in this chat yet</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {chatDocsMessages.map((msg) => {
                          const fileName = msg.fileName || msg.content || 'Document';
                          const fileExt = fileName.split('.').pop()?.toUpperCase() || 'FILE';
                          const fileSizeStr = msg.fileSize ? `${(msg.fileSize / 1024 / 1024).toFixed(1)} MB` : '';

                          return (
                            <div 
                              key={msg.id}
                              className="p-3 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center shrink-0 font-black text-[10px]">
                                  {fileExt.slice(0, 4)}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-zinc-200 truncate">{fileName}</p>
                                  <p className="text-[10px] text-zinc-400">
                                    {fileSizeStr ? `${fileSizeStr} • ` : ''}{formatWhatsAppDateHeader(msg.timestamp)}
                                  </p>
                                </div>
                              </div>
                              <a
                                href={msg.mediaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white border border-white/5 transition-colors"
                                title="Download / View"
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            </div>
                          );
                        })}
                      </div>
                    )
                  )}

                  {/* TAB 3: LINKS */}
                  {mediaGalleryTab === 'links' && (
                    chatLinksMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-zinc-500 py-16 gap-2">
                        <Radio className="w-12 h-12 opacity-30 text-blue-400" />
                        <p className="text-xs">No links shared in this chat yet</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {chatLinksMessages.map((msg) => {
                          const matchedUrls = msg.content.match(/https?:\/\/[^\s]+/g) || [];
                          const firstUrl = matchedUrls[0] || '';
                          let domain = '';
                          try {
                            domain = new URL(firstUrl).hostname.replace('www.', '');
                          } catch (e) {
                            domain = firstUrl;
                          }

                          return (
                            <div 
                              key={msg.id}
                              className="p-3 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-colors flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                                  <Search className="w-4.5 h-4.5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-pink-400 truncate">{domain}</p>
                                  <p className="text-[11px] text-zinc-300 truncate">{msg.content}</p>
                                  <p className="text-[10px] text-zinc-500">{formatWhatsAppDateHeader(msg.timestamp)}</p>
                                </div>
                              </div>
                              {firstUrl && (
                                <a
                                  href={firstUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 rounded-xl bg-pink-600/20 hover:bg-pink-600/30 text-pink-400 border border-pink-500/20 transition-colors shrink-0"
                                  title="Open link"
                                >
                                  <Forward className="w-4 h-4" />
                                </a>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* WhatsApp Style Full Interactive Image Editor Modal */}
      {Boolean(showImageEditorModal) && editingImageUrl && (
        <div 
          onClick={() => closeImageEditor()}
          className="fixed inset-0 z-[100001] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-between p-4 animate-fade-in select-none"
        >
          {/* Header Bar */}
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl flex items-center justify-between z-20 pb-2 border-b border-white/10"
          >
            <div className="flex items-center gap-2">
              <button 
                type="button"
                onClick={(e) => { 
                  e.stopPropagation(); 
                  closeImageEditor();
                }}
                className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="font-bold text-sm text-zinc-100">Photo Editor</h3>
            </div>

            {/* Quick Tools Header Bar */}
            <div className="flex items-center gap-1.5">
              {/* Text Tool Toggle */}
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setShowTextInput(prev => !prev); }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 border transition-all ${showTextInput ? 'bg-pink-600 text-white border-pink-500 shadow-lg' : 'bg-white/10 border-white/10 text-zinc-300 hover:bg-white/20'}`}
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Text</span>
              </button>

              {/* Drawing Pen Toggle */}
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setIsPenActive(prev => !prev); }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 border transition-all ${isPenActive ? 'bg-pink-600 text-white border-pink-500 shadow-lg animate-pulse' : 'bg-white/10 border-white/10 text-zinc-300 hover:bg-white/20'}`}
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Pen</span>
              </button>

              {/* Step-by-Step Undo Button (Only visible if user has made edits) */}
              {historyIndex >= 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (historyIndex > 0) {
                      const prevStep = editorHistory[historyIndex - 1];
                      applySnapshot(prevStep);
                      setHistoryIndex(prev => prev - 1);
                    } else {
                      // Revert to original clean state
                      setImageRotation(0);
                      setImageFilter('none');
                      setEditorText('');
                      setEditorTextPos({ x: 50, y: 50 });
                      setEditorTextScale(1);
                      drawingStrokesRef.current = [];
                      currentStrokeRef.current = [];
                      redrawCanvas();
                      setHistoryIndex(-1);
                    }
                  }}
                  className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all animate-in fade-in"
                  title="Undo Step"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
              )}

              {/* Step-by-Step Redo Button (Only visible if an undo was performed) */}
              {historyIndex >= 0 && historyIndex < editorHistory.length - 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const nextStep = editorHistory[historyIndex + 1];
                    applySnapshot(nextStep);
                    setHistoryIndex(prev => prev + 1);
                  }}
                  className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all animate-in fade-in"
                  title="Redo Step"
                >
                  <Redo2 className="w-4 h-4" />
                </button>
              )}

              {/* Rotate */}
              <button
                type="button"
                onClick={(e) => { 
                  e.stopPropagation(); 
                  const nextRot = (imageRotation + 90) % 360;
                  setImageRotation(nextRot);
                  pushEditorSnapshot({ rotation: nextRot });
                }}
                className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all"
                title="Rotate"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive Canvas & Preview Area */}
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl flex-1 flex items-center justify-center my-3 overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 p-4 relative"
            onMouseMove={(e) => {
              if (!isDraggingText || !containerPreviewRef.current) return;
              const rect = containerPreviewRef.current.getBoundingClientRect();
              const xPercent = Math.max(10, Math.min(90, ((e.clientX - rect.left) / rect.width) * 100));
              const yPercent = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
              setEditorTextPos({ x: xPercent, y: yPercent });
            }}
            onTouchMove={(e) => {
              if (!isDraggingText || !containerPreviewRef.current || !e.touches[0]) return;
              const rect = containerPreviewRef.current.getBoundingClientRect();
              const xPercent = Math.max(10, Math.min(90, ((e.touches[0].clientX - rect.left) / rect.width) * 100));
              const yPercent = Math.max(10, Math.min(90, ((e.touches[0].clientY - rect.top) / rect.height) * 100));
              setEditorTextPos({ x: xPercent, y: yPercent });
            }}
            onMouseUp={() => {
              if (isDraggingText) {
                setIsDraggingText(false);
                pushEditorSnapshot({ textPos: editorTextPos });
              }
            }}
            onTouchEnd={() => {
              if (isDraggingText) {
                setIsDraggingText(false);
                pushEditorSnapshot({ textPos: editorTextPos });
              }
            }}
          >
            <div 
              ref={containerPreviewRef}
              className="relative flex items-center justify-center max-w-full max-h-[58vh] overflow-hidden"
            >
              <img 
                src={editingImageUrl}
                alt="Edit target"
                className={`max-w-full max-h-[58vh] transition-all duration-300 ${imageFitMode === 'cover' ? 'w-full h-full object-cover' : 'object-contain'}`}
                style={{ 
                  transform: `rotate(${imageRotation}deg)`,
                  filter: imageFilter === 'grayscale' ? 'grayscale(100%)' : imageFilter === 'sepia' ? 'sepia(100%)' : imageFilter === 'vintage' ? 'sepia(60%) contrast(120%)' : imageFilter === 'vibrant' ? 'saturate(220%) contrast(110%)' : imageFilter === 'emerald' ? 'hue-rotate(90deg) saturate(140%)' : imageFilter === 'warm' ? 'sepia(40%) saturate(150%) hue-rotate(-20deg)' : imageFilter === 'invert' ? 'invert(100%)' : imageFilter === 'cyberpunk' ? 'hue-rotate(280deg) saturate(250%) contrast(130%)' : imageFilter === 'neon' ? 'hue-rotate(180deg) saturate(300%) brightness(110%)' : imageFilter === 'sunset' ? 'sepia(70%) hue-rotate(-30deg) saturate(200%)' : imageFilter === 'drama' ? 'contrast(180%) saturate(130%) brightness(90%)' : imageFilter === 'cool' ? 'hue-rotate(190deg) saturate(120%) contrast(105%)' : imageFilter === 'golden' ? 'sepia(50%) saturate(180%) brightness(105%)' : imageFilter === 'noir' ? 'grayscale(100%) contrast(200%) brightness(80%)' : imageFilter === 'pastel' ? 'saturate(80%) brightness(120%) contrast(90%)' : 'none'
                }}
              />

              {/* Draggable & Resizable Text Overlay */}
              {editorText && (
                <div 
                  onMouseDown={(e) => { e.stopPropagation(); setIsDraggingText(true); }}
                  onTouchStart={(e) => { e.stopPropagation(); setIsDraggingText(true); }}
                  className="absolute cursor-move select-none touch-none z-30 flex flex-col items-center gap-1 group"
                  style={{ 
                    left: `${editorTextPos.x}%`,
                    top: `${editorTextPos.y}%`,
                    transform: 'translate(-50%, -50%)'
                  }}
                >
                  <p 
                    className="font-bold text-center drop-shadow-2xl px-3 py-1.5 rounded-2xl max-w-xs break-words active:scale-105 transition-transform"
                    style={{ 
                      color: editorColor,
                      fontFamily: editorFont === 'serif' ? 'Georgia, serif' : editorFont === 'mono' ? 'Courier New, monospace' : editorFont === 'script' ? 'Brush Script MT, cursive' : editorFont === 'impact' ? 'Impact, sans-serif' : editorFont === 'comic' ? 'Comic Sans MS, cursive' : editorFont === 'futuristic' ? 'Trebuchet MS, sans-serif' : editorFont === 'gothic' ? 'Palatino, serif' : editorFont === 'neon' ? 'Lucida Console, monospace' : editorFont === 'marker' ? 'Arial Black, sans-serif' : 'system-ui, -apple-system, sans-serif',
                      fontSize: `${1.1 * editorTextScale}rem`,
                      textShadow: '0 2px 10px rgba(0,0,0,0.85)'
                    }}
                  >
                    {editorText}
                  </p>

                  {/* Size Scaling Controls */}
                  <div className="hidden group-hover:flex items-center gap-1 bg-black/70 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/10 text-[10px]">
                    <button
                      type="button"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        const nextScale = Math.max(0.6, editorTextScale - 0.2);
                        setEditorTextScale(nextScale); 
                        pushEditorSnapshot({ textScale: nextScale });
                      }}
                      className="px-1.5 py-0.5 hover:text-pink-400 font-bold"
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        const nextScale = Math.min(2.5, editorTextScale + 0.2);
                        setEditorTextScale(nextScale); 
                        pushEditorSnapshot({ textScale: nextScale });
                      }}
                      className="px-1.5 py-0.5 hover:text-pink-400 font-bold"
                    >
                      A+
                    </button>
                  </div>
                </div>
              )}

              {/* Freehand Vector Drawing Canvas Overlay */}
              <canvas
                ref={drawingCanvasRef}
                onMouseDown={(e) => {
                  if (!isPenActive || !drawingCanvasRef.current) return;
                  const canvas = drawingCanvasRef.current;
                  const ctx = canvas.getContext('2d');
                  if (!ctx) return;
                  const rect = canvas.getBoundingClientRect();
                  const scaleX = canvas.width / rect.width;
                  const scaleY = canvas.height / rect.height;
                  const x = (e.clientX - rect.left) * scaleX;
                  const y = (e.clientY - rect.top) * scaleY;

                  currentStrokeRef.current = [{ x, y }];
                  setIsDrawing(true);

                  ctx.beginPath();
                  ctx.strokeStyle = penColorRef.current;
                  ctx.lineWidth = penSizeRef.current;
                  ctx.lineCap = 'round';
                  ctx.lineJoin = 'round';
                  ctx.moveTo(x, y);
                }}
                onTouchStart={(e) => {
                  if (!isPenActive || !drawingCanvasRef.current || !e.touches[0]) return;
                  const canvas = drawingCanvasRef.current;
                  const ctx = canvas.getContext('2d');
                  if (!ctx) return;
                  const rect = canvas.getBoundingClientRect();
                  const scaleX = canvas.width / rect.width;
                  const scaleY = canvas.height / rect.height;
                  const x = (e.touches[0].clientX - rect.left) * scaleX;
                  const y = (e.touches[0].clientY - rect.top) * scaleY;

                  currentStrokeRef.current = [{ x, y }];
                  setIsDrawing(true);

                  ctx.beginPath();
                  ctx.strokeStyle = penColorRef.current;
                  ctx.lineWidth = penSizeRef.current;
                  ctx.lineCap = 'round';
                  ctx.lineJoin = 'round';
                  ctx.moveTo(x, y);
                }}
                onMouseMove={(e) => {
                  if (!isDrawing || !isPenActive || !drawingCanvasRef.current) return;
                  const canvas = drawingCanvasRef.current;
                  const ctx = canvas.getContext('2d');
                  if (!ctx) return;
                  const rect = canvas.getBoundingClientRect();
                  const scaleX = canvas.width / rect.width;
                  const scaleY = canvas.height / rect.height;
                  const x = (e.clientX - rect.left) * scaleX;
                  const y = (e.clientY - rect.top) * scaleY;

                  currentStrokeRef.current.push({ x, y });

                  ctx.strokeStyle = penColorRef.current;
                  ctx.lineWidth = penSizeRef.current;
                  ctx.lineCap = 'round';
                  ctx.lineJoin = 'round';
                  ctx.lineTo(x, y);
                  ctx.stroke();
                }}
                onTouchMove={(e) => {
                  if (!isDrawing || !isPenActive || !drawingCanvasRef.current || !e.touches[0]) return;
                  const canvas = drawingCanvasRef.current;
                  const ctx = canvas.getContext('2d');
                  if (!ctx) return;
                  const rect = canvas.getBoundingClientRect();
                  const scaleX = canvas.width / rect.width;
                  const scaleY = canvas.height / rect.height;
                  const x = (e.touches[0].clientX - rect.left) * scaleX;
                  const y = (e.touches[0].clientY - rect.top) * scaleY;

                  currentStrokeRef.current.push({ x, y });

                  ctx.strokeStyle = penColorRef.current;
                  ctx.lineWidth = penSizeRef.current;
                  ctx.lineCap = 'round';
                  ctx.lineJoin = 'round';
                  ctx.lineTo(x, y);
                  ctx.stroke();
                }}
                onMouseUp={() => {
                  if (isDrawing) {
                    setIsDrawing(false);
                    if (currentStrokeRef.current.length > 0) {
                      drawingStrokesRef.current.push({
                        points: [...currentStrokeRef.current],
                        color: penColorRef.current,
                        size: penSizeRef.current
                      });
                      currentStrokeRef.current = [];
                      pushEditorSnapshot();
                    }
                  }
                }}
                onTouchEnd={() => {
                  if (isDrawing) {
                    setIsDrawing(false);
                    if (currentStrokeRef.current.length > 0) {
                      drawingStrokesRef.current.push({
                        points: [...currentStrokeRef.current],
                        color: penColorRef.current,
                        size: penSizeRef.current
                      });
                      currentStrokeRef.current = [];
                      pushEditorSnapshot();
                    }
                  }
                }}
                className={`absolute inset-0 w-full h-full ${isPenActive ? 'cursor-crosshair pointer-events-auto z-20' : 'pointer-events-none'}`}
              />
            </div>
          </div>

          {/* Interactive Toolbars */}
          <div 
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#16191f] border border-white/10 rounded-3xl p-4 flex flex-col gap-3 shadow-2xl z-20"
          >
            {/* Drawing Pen Color & Size Palette Strip */}
            {isPenActive && (
              <div className="flex flex-col gap-2 p-2.5 bg-white/5 border border-white/5 rounded-2xl animate-in slide-in-from-bottom-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-pink-400">Pen Color & Thickness</span>

                  {/* Pen Size Selector */}
                  <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl">
                    {[
                      { label: 'Fine', size: 4, dot: 'w-1.5 h-1.5' },
                      { label: 'Medium', size: 8, dot: 'w-2 h-2' },
                      { label: 'Bold', size: 14, dot: 'w-2.5 h-2.5' },
                      { label: 'Marker', size: 24, dot: 'w-3 h-3' }
                    ].map((item) => (
                      <button
                        key={item.size}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPenSize(item.size);
                        }}
                        className={`px-2 py-0.5 rounded-lg flex items-center gap-1 text-[10px] font-bold transition-all ${
                          penSize === item.size
                            ? 'bg-pink-600 text-white shadow-md scale-105'
                            : 'text-zinc-400 hover:text-white hover:bg-white/10'
                        }`}
                        title={`${item.label} Pen (${item.size}px)`}
                      >
                        <span className={`rounded-full bg-current ${item.dot}`} />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  {['#ffffff', '#25d366', '#ec4899', '#06b6d4', '#f97316', '#a855f7', '#eab308', '#ef4444', '#84cc16', '#6366f1', '#14b8a6', '#c084fc', '#fb7185', '#18181b'].map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setPenColor(color); 
                      }}
                      className={`w-5 h-5 rounded-full border border-white/20 transition-transform shrink-0 ${penColor === color ? 'scale-125 ring-2 ring-white' : 'hover:scale-110'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Text Overlay Controls Drawer */}
            {showTextInput && (
              <div className="flex flex-col gap-2.5 p-3 bg-white/5 border border-white/5 rounded-2xl animate-in slide-in-from-bottom-2 max-w-full">
                <input
                  type="text"
                  placeholder="Type text on photo (drag to move)..."
                  value={editorText}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEditorText(val);
                    pushEditorSnapshot({ text: val });
                  }}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* Font Style Picker */}
                  <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl text-[10px] font-bold overflow-x-auto no-scrollbar max-w-full">
                    {(['sans', 'serif', 'mono', 'script', 'impact', 'comic', 'futuristic', 'gothic', 'neon', 'marker'] as const).map((font) => (
                      <button
                        key={font}
                        type="button"
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          setEditorFont(font); 
                          pushEditorSnapshot({ textFont: font });
                        }}
                        className={`px-2 py-1 rounded-lg capitalize transition-colors ${editorFont === font ? 'bg-pink-600 text-white' : 'text-zinc-400 hover:text-white'}`}
                      >
                        {font}
                      </button>
                    ))}
                  </div>

                  {/* Color Palette */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                    {['#ffffff', '#25d366', '#ec4899', '#06b6d4', '#f97316', '#a855f7', '#eab308', '#ef4444', '#84cc16', '#6366f1', '#14b8a6', '#c084fc', '#fb7185', '#18181b'].map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={(e) => { 
                          e.stopPropagation(); 
                          setEditorColor(color); 
                          pushEditorSnapshot({ textColor: color });
                        }}
                        className={`w-5 h-5 rounded-full border border-white/20 transition-transform shrink-0 ${editorColor === color ? 'scale-125 ring-2 ring-white' : 'hover:scale-110'}`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Filter Strip */}
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Filters</span>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                {[
                  { id: 'none', label: 'Original' },
                  { id: 'vibrant', label: 'Vibrant' },
                  { id: 'cyberpunk', label: 'Cyberpunk' },
                  { id: 'neon', label: 'Neon' },
                  { id: 'sunset', label: 'Sunset' },
                  { id: 'drama', label: 'Drama' },
                  { id: 'noir', label: 'Noir' },
                  { id: 'golden', label: 'Golden' },
                  { id: 'cool', label: 'Cool' },
                  { id: 'emerald', label: 'Emerald' },
                  { id: 'vintage', label: 'Vintage' },
                  { id: 'sepia', label: 'Sepia' },
                  { id: 'grayscale', label: 'B & W' },
                  { id: 'warm', label: 'Warm' },
                  { id: 'pastel', label: 'Pastel' },
                  { id: 'invert', label: 'Invert' }
                ].map((f) => {
                  const isActive = imageFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setImageFilter(f.id as any); 
                        pushEditorSnapshot({ filter: f.id as any });
                      }}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all shrink-0 active:scale-95 ${
                        isActive 
                          ? 'bg-pink-600 border-pink-500 text-white shadow-lg shadow-pink-600/20 scale-105' 
                          : 'bg-white/5 border-white/5 text-zinc-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons: Save, Forward, View Once Toggle, Send */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2">
                {/* Save to Device */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const link = document.createElement('a');
                    link.href = editingImageUrl;
                    link.download = `edited_photo_${Date.now()}.jpg`;
                    link.target = '_blank';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    toast.success("Saved photo to device");
                  }}
                  className="px-3.5 py-2 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-xs font-bold text-zinc-300 flex items-center gap-1.5 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Save</span>
                </button>

                {/* Forward */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setForwardMessage({
                      content: editorText || 'Edited Photo',
                      mediaType: 'image',
                      mediaUrl: editingImageUrl
                    });
                    closeImageEditor();
                  }}
                  className="px-3.5 py-2 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 text-xs font-bold text-zinc-300 flex items-center gap-1.5 transition-all"
                >
                  <Forward className="w-4 h-4" />
                  <span>Forward</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {isStatusImageEditing ? (
                  <button
                    type="button"
                    disabled={isApplyingStatusEdits}
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (!editingImageUrl) return;
                      setIsApplyingStatusEdits(true);
                      try {
                        const finalUrl = await exportEditedPhoto(editingImageUrl, imageFilter, imageRotation);
                        setStatusFilePreview(finalUrl);
                        
                        // Instant 0ms Base64 File conversion without network fetch delays
                        const dataURLtoFile = (dataurl: string, filename: string): File => {
                          const arr = dataurl.split(',');
                          const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
                          const bstr = atob(arr[1]);
                          let n = bstr.length;
                          const u8arr = new Uint8Array(n);
                          while (n--) {
                            u8arr[n] = bstr.charCodeAt(n);
                          }
                          return new File([u8arr], filename, { type: mime });
                        };

                        const editedFile = dataURLtoFile(finalUrl, `status_photo_${Date.now()}.jpg`);
                        setStatusFile(editedFile);

                        closeImageEditor();
                        toast.success("Photo edits applied!");
                      } catch (err) {
                        console.error("Failed to apply status edits:", err);
                        toast.error("Failed to apply edits");
                      } finally {
                        setIsApplyingStatusEdits(false);
                      }
                    }}
                    className="px-5 py-2 rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-black text-xs shadow-lg shadow-pink-600/30 flex items-center gap-2 transition-all scale-105 disabled:opacity-50"
                  >
                    {isApplyingStatusEdits && (
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    )}
                    <span>{isApplyingStatusEdits ? "Applying Edits..." : "Apply to Status"}</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsEditorViewOnce(prev => !prev);
                      }}
                      className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all ${
                        isEditorViewOnce 
                          ? 'bg-pink-600 border-pink-500 text-white shadow-lg shadow-pink-600/40 scale-105 ring-2 ring-pink-500/50 font-extrabold' 
                          : 'bg-white/5 border-pink-500/30 text-pink-400 hover:text-pink-300 hover:bg-pink-500/10'
                      }`}
                      title={isEditorViewOnce ? "View once message ON" : "Set message to view once"}
                    >
                      <ViewOnceIcon className={`w-4.5 h-4.5 ${isEditorViewOnce ? 'text-white' : 'text-pink-400'}`} active={true} />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!selectedChat || !editingImageUrl) return;
                        addDoc(collection(db, "chats", selectedChat.id, "messages"), {
                          chatId: selectedChat.id,
                          senderId: user.uid,
                          senderName: user.displayName || 'User',
                          senderPhoto: user.photoURL || '',
                          content: editorText || '📷 Photo',
                          mediaUrl: editingImageUrl,
                          mediaType: 'image',
                          isViewOnce: isEditorViewOnce,
                          timestamp: new Date().toISOString(),
                          createdAt: serverTimestamp()
                        });
                        updateDoc(doc(db, "chats", selectedChat.id), {
                          lastMessage: isEditorViewOnce ? '📷 View once photo' : '📷 Photo',
                          lastMessageTimestamp: new Date().toISOString()
                        });
                        toast.success(isEditorViewOnce ? "Sent View Once photo" : "Sent photo");
                        setShowImageEditorModal(false);
                      }}
                      className="w-10 h-10 rounded-full bg-pink-600 hover:bg-pink-700 text-white flex items-center justify-center shadow-lg shadow-pink-600/20 transition-all active:scale-95 shrink-0"
                    >
                      <Send className="w-4 h-4 ml-0.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Status Creation Suite Modal */}
      {showCreateStatusModal && (
        <div 
          onClick={resetStatusCreationState}
          className="fixed inset-0 z-[100000] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4 animate-fade-in select-none"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#14161d] border border-white/10 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
          >
            {/* Header Tabs */}
            <div className="p-4 border-b border-white/10 bg-white/5 flex items-center justify-between">
              <h3 className="font-bold text-base text-zinc-100">Add Status (Disappears in 24h)</h3>
              <button onClick={resetStatusCreationState} className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex border-b border-white/10 bg-white/[0.02] p-1.5 gap-1">
              {(['text', 'image', 'video', 'audio'] as const).map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    if (statusCreateType !== type) {
                      setStatusCreateType(type);
                      setStatusFile(null);
                      setStatusFilePreview('');
                      setCapturedMedia(null);
                      setImageFilter('none');
                      setImageRotation(0);
                    }
                  }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize transition-all border ${
                    statusCreateType === type 
                      ? 'bg-pink-600 border-pink-500 text-white shadow-lg shadow-pink-600/20' 
                      : 'bg-transparent border-transparent text-zinc-400 hover:text-white'
                  }`}
                >
                  {type === 'text' ? '🎨 Text' : type === 'image' ? '📷 Photo' : type === 'video' ? '🎥 Video' : '🎤 Voice Note'}
                </button>
              ))}
            </div>

            {/* Content Area */}
            <div className="p-6 flex-1 overflow-y-auto space-y-4">
              {statusCreateType === 'text' && (
                <div className="space-y-4">
                  {/* Live Canvas Preview with WhatsApp Style Canvas Controls */}
                  <div className={`w-full aspect-[16/10] rounded-2xl bg-gradient-to-br ${statusBgColor} p-6 flex items-center justify-center text-center shadow-2xl relative overflow-hidden transition-all duration-300`}>
                    {/* Quick WhatsApp Canvas Overlays: Font (T) & Color (Palette) Section Switches */}
                    <div className="absolute top-3 right-3 flex items-center gap-2 z-20">
                      {/* T Font Button (Shows Font Selection Section & Cycles Font) */}
                      <button
                        type="button"
                        title="Show Fonts & Change Font (T)"
                        onClick={() => {
                          setActiveStatusEditorSection('font');
                          const fonts = [
                            'font-sans',
                            'font-serif',
                            'font-mono',
                            'font-black tracking-tighter uppercase',
                            'italic font-serif',
                            'font-extrabold tracking-widest uppercase',
                            'font-semibold tracking-wide',
                            'font-light tracking-wide italic'
                          ];
                          const idx = fonts.indexOf(statusFontStyle);
                          const nextFont = fonts[(idx + 1) % fonts.length];
                          setStatusFontStyle(nextFont);
                        }}
                        className={`w-9 h-9 rounded-full backdrop-blur-md text-white font-black text-base flex items-center justify-center border transition-all active:scale-95 shadow-lg ${
                          activeStatusEditorSection === 'font'
                            ? 'bg-pink-600 border-pink-400 ring-2 ring-pink-500/50 scale-105 shadow-pink-600/40'
                            : 'bg-black/40 hover:bg-black/70 border-white/20'
                        }`}
                      >
                        T
                      </button>

                      {/* Color Palette Button (Shows Color Picker Section & Cycles Colors) */}
                      <button
                        type="button"
                        title="Show Color Picker & Change Color"
                        onClick={() => {
                          setActiveStatusEditorSection('color');
                          const colors = [
                            'from-pink-600 via-rose-600 to-purple-800',
                            'from-purple-600 via-pink-600 to-red-600',
                            'from-emerald-500 via-teal-600 to-cyan-800',
                            'from-amber-500 via-orange-600 to-red-700',
                            'from-blue-600 via-indigo-600 to-purple-900',
                            'from-rose-600 via-pink-500 to-amber-500',
                            'from-violet-600 via-purple-700 to-indigo-900',
                            'from-cyan-500 via-blue-600 to-indigo-800',
                            'from-lime-500 via-emerald-600 to-teal-800',
                            'from-[#0f172a] via-[#1e1b4b] to-[#311042]',
                            'from-fuchsia-600 via-pink-600 to-rose-700',
                            'from-yellow-400 via-amber-500 to-red-600',
                            'from-slate-900 via-purple-950 to-zinc-900'
                          ];
                          const idx = colors.indexOf(statusBgColor);
                          const nextBg = colors[(idx + 1) % colors.length];
                          setStatusBgColor(nextBg);
                        }}
                        className={`w-9 h-9 rounded-full backdrop-blur-md text-white flex items-center justify-center border transition-all active:scale-95 shadow-lg ${
                          activeStatusEditorSection === 'color'
                            ? 'bg-pink-600 border-pink-400 ring-2 ring-pink-500/50 scale-105 shadow-pink-600/40'
                            : 'bg-black/40 hover:bg-black/70 border-white/20'
                        }`}
                      >
                        🎨
                      </button>
                    </div>

                    {/* Active Font Badge Tag on Top Left */}
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-[10px] font-black text-white uppercase tracking-wider z-10">
                      {statusFontStyle === 'font-sans' ? 'Modern'
                        : statusFontStyle === 'font-serif' ? 'Classic'
                        : statusFontStyle === 'font-mono' ? 'Typewriter'
                        : statusFontStyle === 'font-black tracking-tighter uppercase' ? 'Bold'
                        : statusFontStyle === 'italic font-serif' ? 'Cursive'
                        : statusFontStyle === 'font-extrabold tracking-widest uppercase' ? 'Cyber'
                        : statusFontStyle === 'font-semibold tracking-wide' ? 'Playful'
                        : 'Elegant'}
                    </div>

                    <p className={`text-white font-black text-2xl md:text-3xl leading-snug tracking-tight drop-shadow-md max-w-sm ${statusFontStyle}`}>
                      {statusText.trim() || 'Type your status here...'}
                    </p>
                  </div>

                  <textarea
                    rows={3}
                    placeholder="Type status message..."
                    value={statusText}
                    onChange={(e) => setStatusText(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-pink-500/50 resize-none"
                  />

                  {/* Section Switcher Tabs (Font Selection vs Color Selection) */}
                  <div className="flex border-b border-white/10 p-1 bg-white/5 rounded-xl gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveStatusEditorSection('font')}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        activeStatusEditorSection === 'font'
                          ? 'bg-pink-600 text-white shadow-md'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      🔤 Typography Fonts
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStatusEditorSection('color')}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        activeStatusEditorSection === 'color'
                          ? 'bg-pink-600 text-white shadow-md'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      🎨 Colors & Gradients
                    </button>
                  </div>

                  {/* SECTION A: Typography Font Selector */}
                  {activeStatusEditorSection === 'font' && (
                    <div className="space-y-2 animate-in fade-in duration-150">
                      <span className="text-xs font-bold text-zinc-400">Select Typography Font</span>
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                        {[
                          { id: 'font-sans', label: 'Modern', sample: 'Aa' },
                          { id: 'font-serif', label: 'Classic', sample: 'Aa' },
                          { id: 'font-mono', label: 'Typewriter', sample: 'Aa' },
                          { id: 'font-black tracking-tighter uppercase', label: 'Bold Impact', sample: 'AA' },
                          { id: 'italic font-serif', label: 'Cursive', sample: 'Aa' },
                          { id: 'font-extrabold tracking-widest uppercase', label: 'Cyber', sample: 'AA' },
                          { id: 'font-semibold tracking-wide', label: 'Playful', sample: 'Aa' },
                          { id: 'font-light tracking-wide italic', label: 'Elegant', sample: 'Aa' }
                        ].map(font => (
                          <button
                            key={font.id}
                            type="button"
                            onClick={() => setStatusFontStyle(font.id)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border shrink-0 ${
                              statusFontStyle === font.id
                                ? 'bg-pink-600 border-pink-500 text-white shadow-md shadow-pink-600/30 scale-105'
                                : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                            }`}
                          >
                            <span className={font.id}>{font.label}</span> <span className="text-[10px] opacity-75">({font.sample})</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* SECTION B: Gradient Color Picker */}
                  {activeStatusEditorSection === 'color' && (
                    <div className="space-y-2 animate-in fade-in duration-150">
                      <span className="text-xs font-bold text-zinc-400">Select Background Color & Style</span>
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                        {[
                          'from-pink-600 via-rose-600 to-purple-800',
                          'from-purple-600 via-pink-600 to-red-600',
                          'from-emerald-500 via-teal-600 to-cyan-800',
                          'from-amber-500 via-orange-600 to-red-700',
                          'from-blue-600 via-indigo-600 to-purple-900',
                          'from-rose-600 via-pink-500 to-amber-500',
                          'from-violet-600 via-purple-700 to-indigo-900',
                          'from-cyan-500 via-blue-600 to-indigo-800',
                          'from-lime-500 via-emerald-600 to-teal-800',
                          'from-[#0f172a] via-[#1e1b4b] to-[#311042]',
                          'from-fuchsia-600 via-pink-600 to-rose-700',
                          'from-yellow-400 via-amber-500 to-red-600',
                          'from-slate-900 via-purple-950 to-zinc-900'
                        ].map(bg => (
                          <button
                            key={bg}
                            type="button"
                            onClick={() => setStatusBgColor(bg)}
                            className={`w-9 h-9 rounded-full bg-gradient-to-br ${bg} border-2 transition-transform shrink-0 ${
                              statusBgColor === bg ? 'border-white scale-110 shadow-lg ring-2 ring-pink-500/50' : 'border-transparent opacity-80 hover:opacity-100'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {(statusCreateType === 'image' || statusCreateType === 'video') && (
                <div className="space-y-4">
                  {statusFilePreview ? (
                    <div className="space-y-3">
                      <div className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-black border border-white/10 flex items-center justify-center group shadow-2xl">
                        {statusCreateType === 'image' ? (
                          <img 
                            src={statusFilePreview} 
                            className="w-full h-full object-contain transition-all duration-300" 
                            style={{ filter: getPhotoCssFilter(imageFilter) }}
                          />
                        ) : (
                          <video src={statusFilePreview} controls className="w-full h-full object-contain" />
                        )}
                        
                        {/* Top Left Tool Action Badges: Send to Chat */}
                        <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
                          {/* Send to Chat Button */}
                          <button
                            type="button"
                            onClick={() => {
                              setMediaToSendToChat({ url: statusFilePreview, type: statusCreateType, caption: statusCaption });
                              setSendToChatSelectedIds([]);
                              setSendToChatSearchQuery('');
                              setShowSendToChatModal(true);
                            }}
                            className="p-2 rounded-full bg-blue-600/80 hover:bg-blue-600 text-white backdrop-blur-md border border-blue-400/30 transition-all shadow-lg flex items-center justify-center"
                            title="Send this photo/video to a chat"
                          >
                            <Forward className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Remove Image/Video Button */}
                        <button
                          type="button"
                          onClick={() => { setStatusFile(null); setStatusFilePreview(''); }}
                          className="absolute top-3 right-3 p-2 rounded-full bg-black/70 text-white hover:bg-red-600 transition-all border border-white/20 z-10"
                          title="Remove media"
                        >
                          <X className="w-4 h-4" />
                        </button>

                        {/* WhatsApp Photo Editor Launcher Badge (For Images) */}
                        {statusCreateType === 'image' && (
                          <button
                            type="button"
                            onClick={() => openImageEditor(statusFilePreview, true)}
                            className="absolute bottom-3 right-3 px-3.5 py-1.5 rounded-full bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs shadow-lg shadow-pink-600/40 border border-white/20 flex items-center gap-1.5 transition-all scale-105"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit & Filter Photo</span>
                          </button>
                        )}
                      </div>

                      {/* WhatsApp Style Multi-Media Reel Bar */}
                      {statusFilesList.length > 0 && (
                        <div className="p-3 bg-white/5 border border-white/10 rounded-2xl space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-zinc-300">
                              Status Reel ({statusFilesList.length} item{statusFilesList.length === 1 ? '' : 's'})
                            </span>

                            <div className="flex items-center gap-1.5">
                              {/* Add with Live Camera */}
                              <button
                                type="button"
                                onClick={() => {
                                  setIsCameraTargetStatus(true);
                                  setCameraMode(statusCreateType === 'video' ? 'video' : 'photo');
                                  setShowCameraModal(true);
                                }}
                                className="px-2.5 py-1 rounded-xl bg-pink-600/30 hover:bg-pink-600 border border-pink-500/40 text-pink-300 hover:text-white text-[11px] font-bold flex items-center gap-1 transition-all"
                                title="Snap or record another content with camera"
                              >
                                <Camera className="w-3.5 h-3.5" />
                                <span>Camera</span>
                              </button>

                              {/* Add from Gallery */}
                              <label className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-zinc-200 hover:text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all">
                                <Plus className="w-3.5 h-3.5" />
                                <span>Gallery</span>
                                <input
                                  type="file"
                                  multiple
                                  accept="image/*,video/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const files = Array.from(e.target.files || []);
                                    if (files.length > 0) {
                                      const newItems = files.map(file => ({
                                        file,
                                        previewUrl: URL.createObjectURL(file),
                                        type: (file.type.startsWith('video') ? 'video' : 'image') as 'image' | 'video',
                                        caption: '',
                                        isViewOnce: false,
                                        filter: 'none' as PhotoFilterType,
                                        rotation: 0
                                      }));
                                      setStatusFilesList(prev => [...prev, ...newItems]);
                                    }
                                  }}
                                />
                              </label>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                            {statusFilesList.map((item, idx) => {
                              const isSelected = idx === activeStatusFileIndex;
                              return (
                                <div key={idx} className="relative group shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveStatusFileIndex(idx);
                                      setStatusFile(item.file);
                                      setStatusFilePreview(item.previewUrl);
                                      setStatusCreateType(item.type);
                                      setStatusCaption(item.caption || '');
                                      setIsStatusViewOnce(!!item.isViewOnce);
                                      setImageFilter(item.filter || 'none');
                                      setImageRotation(item.rotation || 0);
                                    }}
                                    className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition-all relative ${
                                      isSelected ? 'border-pink-500 scale-105 shadow-lg shadow-pink-600/40 ring-2 ring-pink-500/50' : 'border-white/20 opacity-70 hover:opacity-100'
                                    }`}
                                  >
                                    {item.isViewOnce && (
                                      <div className="absolute top-1 left-1 px-1 py-0.5 rounded-full bg-pink-600 border border-white/40 text-white font-extrabold text-[8px] flex items-center justify-center shadow-md z-10">
                                        <ViewOnceIcon className="w-2.5 h-2.5 text-white" active={true} />
                                      </div>
                                    )}
                                    {item.type === 'image' ? (
                                      <img src={item.previewUrl} className="w-full h-full object-cover" />
                                    ) : (
                                      <video src={item.previewUrl} className="w-full h-full object-cover pointer-events-none" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setStatusFilesList(prev => {
                                        const filtered = prev.filter((_, i) => i !== idx);
                                        if (filtered.length > 0) {
                                          const newIdx = Math.min(activeStatusFileIndex, filtered.length - 1);
                                          setActiveStatusFileIndex(newIdx);
                                          setStatusFile(filtered[newIdx].file);
                                          setStatusFilePreview(filtered[newIdx].previewUrl);
                                          setStatusCreateType(filtered[newIdx].type);
                                        } else {
                                          setStatusFile(null);
                                          setStatusFilePreview('');
                                        }
                                        return filtered;
                                      });
                                    }}
                                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md hover:scale-110 transition-transform z-10"
                                    title="Remove item"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Quick Photo Filter & Rotate Suite below preview */}
                      {statusCreateType === 'image' && (
                        <div className="p-3 bg-white/5 border border-white/10 rounded-2xl space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-zinc-300 flex items-center gap-1">
                              <Pencil className="w-3.5 h-3.5 text-pink-400" />
                              Photo Filters & Edits
                            </span>
                            <button
                              type="button"
                              onClick={() => openImageEditor(statusFilePreview, true)}
                              className="text-[11px] font-bold text-pink-400 hover:underline flex items-center gap-1"
                            >
                              <span>Full Editor Modal</span>
                              <span>→</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                            {[
                              { id: 'none', label: 'Original' },
                              { id: 'vintage', label: 'Vintage' },
                              { id: 'noir', label: 'B&W Noir' },
                              { id: 'vivid', label: 'Vivid' },
                              { id: 'warm', label: 'Warm Sun' },
                              { id: 'cool', label: 'Cool Ice' },
                              { id: 'dramatic', label: 'Dramatic' }
                            ].map(filter => (
                              <button
                                key={filter.id}
                                type="button"
                                onClick={() => {
                                  const newFilter = filter.id as PhotoFilterType;
                                  setImageFilter(newFilter);
                                  if (statusFilesList.length > 0 && activeStatusFileIndex < statusFilesList.length) {
                                    setStatusFilesList(prev => prev.map((item, idx) => 
                                      idx === activeStatusFileIndex ? { ...item, filter: newFilter } : item
                                    ));
                                  }
                                }}
                                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all border shrink-0 ${
                                  imageFilter === filter.id
                                    ? 'bg-pink-600 border-pink-500 text-white shadow-md scale-105'
                                    : 'bg-white/10 hover:bg-white/20 text-zinc-200 border-white/10'
                                }`}
                              >
                                {filter.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col md:flex-row gap-3">
                      {/* Live Camera Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsCameraTargetStatus(true);
                          setCameraMode(statusCreateType === 'video' ? 'video' : 'photo');
                          setShowCameraModal(true);
                        }}
                        className="flex-1 p-6 rounded-2xl bg-gradient-to-br from-pink-600/20 to-purple-600/20 border border-pink-500/30 hover:border-pink-500/60 flex flex-col items-center justify-center gap-2 transition-all hover:scale-[1.02] shadow-xl group cursor-pointer"
                      >
                        <div className="w-12 h-12 rounded-full bg-pink-600 text-white flex items-center justify-center shadow-lg shadow-pink-600/40 group-hover:scale-110 transition-transform">
                          <Camera className="w-6 h-6" />
                        </div>
                        <span className="text-xs font-black text-white">
                          {statusCreateType === 'video' ? 'Record Video with Camera' : 'Snap Photo with Camera'}
                        </span>
                        <span className="text-[10px] text-zinc-400 text-center">
                          {statusCreateType === 'video' ? 'Open live camera to record video' : 'Open live camera to take photo'}
                        </span>
                      </button>

                      {/* File / Gallery Upload Button */}
                      <label className="flex-1 p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.02] group shadow-xl">
                        <div className="w-12 h-12 rounded-full bg-white/10 text-zinc-300 flex items-center justify-center group-hover:scale-110 transition-transform">
                          <ImageIcon className="w-6 h-6 text-pink-400" />
                        </div>
                        <span className="text-xs font-black text-white">
                          {statusCreateType === 'video' ? 'Choose Video from Gallery' : 'Choose Photo from Gallery'}
                        </span>
                        <span className="text-[10px] text-zinc-400 text-center">
                          {statusCreateType === 'video' ? 'Select existing video file' : 'Select existing photo file'}
                        </span>
                        <input
                          type="file"
                          multiple
                          accept={statusCreateType === 'image' ? 'image/*' : 'video/*'}
                          className="hidden"
                          onChange={(e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length > 0) {
                              const newItems = files.map(file => {
                                const isVid = file.type.startsWith('video');
                                const url = URL.createObjectURL(file);
                                return {
                                  file,
                                  previewUrl: url,
                                  type: (isVid ? 'video' : 'image') as 'image' | 'video',
                                  caption: '',
                                  isViewOnce: false,
                                  filter: 'none' as PhotoFilterType,
                                  rotation: 0
                                };
                              });

                              setStatusFilesList(prev => {
                                const updated = [...prev, ...newItems];
                                if (updated.length === newItems.length) {
                                  setActiveStatusFileIndex(0);
                                  setStatusFile(updated[0].file);
                                  setStatusFilePreview(updated[0].previewUrl);
                                  setStatusCreateType(updated[0].type);
                                }
                                return updated;
                              });
                            }
                          }}
                        />
                      </label>
                    </div>
                  )}

                  <input
                    type="text"
                    placeholder="Add a caption..."
                    value={statusCaption}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStatusCaption(val);
                      if (statusFilesList.length > 0 && activeStatusFileIndex < statusFilesList.length) {
                        setStatusFilesList(prev => prev.map((item, idx) => 
                          idx === activeStatusFileIndex ? { ...item, caption: val } : item
                        ));
                      }
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-pink-500/50"
                  />
                </div>
              )}

              {statusCreateType === 'audio' && (
                <div className="space-y-4 text-center py-4">
                  {statusAudioUrl ? (
                    <StatusAudioWaveformPlayer 
                      audioUrl={statusAudioUrl} 
                      onReRecord={() => { setStatusAudioBlob(null); setStatusAudioUrl(''); }} 
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
                        isRecordingStatusAudio ? 'bg-red-600 animate-pulse text-white' : 'bg-pink-600 text-white'
                      }`}>
                        <Mic className="w-8 h-8" />
                      </div>
                      <p className="text-xs font-bold text-zinc-300">
                        {isRecordingStatusAudio ? `Recording: ${statusAudioTimer}s` : 'Tap to start voice note recording'}
                      </p>
                      {isRecordingStatusAudio ? (
                        <button
                          onClick={stopStatusAudioRecording}
                          className="px-6 py-2 rounded-xl bg-red-600 text-white text-xs font-bold"
                        >
                          Stop Recording
                        </button>
                      ) : (
                        <button
                          onClick={startStatusAudioRecording}
                          className="px-6 py-2 rounded-xl bg-pink-600 text-white text-xs font-bold"
                        >
                          Start Recording
                        </button>
                      )}
                    </div>
                  )}

                  <input
                    type="text"
                    placeholder="Add a caption..."
                    value={statusCaption}
                    onChange={(e) => setStatusCaption(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-pink-500/50"
                  />
                </div>
              )}
            </div>

            <div className="p-4 border-t border-white/10 flex items-center justify-between bg-white/5">
              {/* View Once Toggle Button on Bottom Left */}
              <button
                type="button"
                onClick={() => {
                  const nextVal = !isStatusViewOnce;
                  setIsStatusViewOnce(nextVal);
                  if (statusFilesList.length > 0 && activeStatusFileIndex < statusFilesList.length) {
                    setStatusFilesList(prev => prev.map((item, idx) => 
                      idx === activeStatusFileIndex ? { ...item, isViewOnce: nextVal } : item
                    ));
                  }
                }}
                className={`px-3 py-2 rounded-xl border transition-all flex items-center gap-1.5 text-xs font-bold ${
                  isStatusViewOnce
                    ? 'bg-pink-600 border-pink-400 text-white shadow-lg shadow-pink-600/40 scale-105 ring-2 ring-pink-500/50'
                    : 'bg-white/5 hover:bg-white/10 border-white/10 text-zinc-300'
                }`}
                title={isStatusViewOnce ? "View once is ON (viewers see post only once)" : "Set to view once"}
              >
                <ViewOnceIcon className="w-4 h-4" active={isStatusViewOnce} />
                <span>{isStatusViewOnce ? "View Once ON" : "View Once"}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetStatusCreationState}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isPostingStatus}
                  onClick={handlePostStatus}
                  className="px-6 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shadow-lg shadow-pink-600/20 transition-all flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isPostingStatus ? 'Posting...' : 'Post Status'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Send To Chat / Friends List Selection Modal */}
      {showSendToChatModal && mediaToSendToChat && (
        <div 
          onClick={() => setShowSendToChatModal(false)}
          className="fixed inset-0 z-[100010] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4 animate-in fade-in duration-200 select-none"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-[#181a20] border border-white/10 rounded-3xl w-full max-w-md p-5 shadow-2xl flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Send className="w-5 h-5 text-pink-500" />
                <h3 className="text-base font-bold text-white">Send to Chat</h3>
              </div>
              <button 
                type="button"
                onClick={() => setShowSendToChatModal(false)}
                className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-3 relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search friends or chats..."
                value={sendToChatSearchQuery}
                onChange={(e) => setSendToChatSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-pink-500"
              />
            </div>

            {/* List of Chats & Friends */}
            <div className="flex-1 overflow-y-auto space-y-1.5 my-2 pr-1 custom-scrollbar">
              <p className="text-[10px] font-black uppercase text-zinc-500 px-1">Active Chats</p>
              {chats.filter(c => c.name.toLowerCase().includes(sendToChatSearchQuery.toLowerCase())).map(chat => {
                const isSelected = sendToChatSelectedIds.includes(chat.id);
                return (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => {
                      setSendToChatSelectedIds(prev => 
                        isSelected ? prev.filter(id => id !== chat.id) : [...prev, chat.id]
                      );
                    }}
                    className={`w-full p-3 rounded-2xl flex items-center justify-between transition-all border ${
                      isSelected ? 'bg-pink-600/20 border-pink-500' : 'bg-white/5 border-transparent hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={chat.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${chat.id}`} className="w-9 h-9 rounded-full object-cover" />
                      <div className="text-left min-w-0">
                        <p className="text-xs font-bold text-zinc-200 truncate">{chat.name}</p>
                        <p className="text-[10px] text-zinc-500 capitalize">{chat.type}</p>
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                      isSelected ? 'bg-pink-600 border-pink-600 text-white' : 'border-white/20'
                    }`}>
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}

              <p className="text-[10px] font-black uppercase text-zinc-500 px-1 pt-2">Friends List</p>
              {friends.filter(f => (f.name || f.nickname || '').toLowerCase().includes(sendToChatSearchQuery.toLowerCase())).map(friend => {
                const friendChat = chats.find(c => c.type === 'private' && c.members?.includes(friend.id));
                const targetId = friendChat ? friendChat.id : `friend_${friend.id}`;
                const isSelected = sendToChatSelectedIds.includes(targetId);

                return (
                  <button
                    key={friend.id}
                    type="button"
                    onClick={() => {
                      setSendToChatSelectedIds(prev => 
                        isSelected ? prev.filter(id => id !== targetId) : [...prev, targetId]
                      );
                    }}
                    className={`w-full p-3 rounded-2xl flex items-center justify-between transition-all border ${
                      isSelected ? 'bg-pink-600/20 border-pink-500' : 'bg-white/5 border-transparent hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={friend.profileUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${friend.id}`} className="w-9 h-9 rounded-full object-cover" />
                      <div className="text-left min-w-0">
                        <p className="text-xs font-bold text-zinc-200 truncate">{friend.name || friend.nickname}</p>
                        <p className="text-[10px] text-pink-400 font-semibold">Direct Friend</p>
                      </div>
                    </div>
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                      isSelected ? 'bg-pink-600 border-pink-600 text-white' : 'border-white/20'
                    }`}>
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Footer Submit Button */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-between">
              <span className="text-xs text-zinc-400 font-bold">
                {sendToChatSelectedIds.length} recipient{sendToChatSelectedIds.length === 1 ? '' : 's'} selected
              </span>
              <button
                type="button"
                disabled={sendToChatSelectedIds.length === 0 || isSendingToChats}
                onClick={async () => {
                  if (sendToChatSelectedIds.length === 0 || !mediaToSendToChat) return;
                  setIsSendingToChats(true);
                  try {
                    let permanentUrl = mediaToSendToChat.url;
                    if (mediaToSendToChat.url.startsWith('blob:') || mediaToSendToChat.url.startsWith('data:')) {
                      const res = await fetch(mediaToSendToChat.url);
                      const blob = await res.blob();
                      permanentUrl = await uploadToCloudflare(blob);
                    }

                    for (const id of sendToChatSelectedIds) {
                      let chatId = id;
                      if (id.startsWith('friend_')) {
                        const friendId = id.replace('friend_', '');
                        let existingChat = chats.find(c => c.type === 'private' && c.members?.includes(friendId));
                        if (!existingChat) {
                          const docRef = await addDoc(collection(db, "chats"), {
                            type: 'private',
                            members: [user.uid, friendId],
                            lastMessage: mediaToSendToChat.caption || (mediaToSendToChat.type === 'video' ? '🎥 Video' : '📷 Photo'),
                            updatedAt: serverTimestamp()
                          });
                          chatId = docRef.id;
                        } else {
                          chatId = existingChat.id;
                        }
                      }

                      await addDoc(collection(db, "chats", chatId, "messages"), {
                        chatId: chatId,
                        senderId: user.uid,
                        senderName: currentUserProfile?.name || user.displayName || user.name || 'User',
                        senderPhoto: currentUserProfile?.profileUrl || user.profileUrl || '',
                        content: mediaToSendToChat.caption || (mediaToSendToChat.type === 'video' ? '🎥 Video' : '📷 Photo'),
                        mediaType: mediaToSendToChat.type,
                        mediaUrl: permanentUrl,
                        timestamp: new Date().toISOString(),
                        createdAt: serverTimestamp()
                      });

                      await updateDoc(doc(db, "chats", chatId), {
                        lastMessage: mediaToSendToChat.caption || (mediaToSendToChat.type === 'video' ? '🎥 Video' : '📷 Photo'),
                        lastMessageTimestamp: new Date().toISOString()
                      });
                    }

                    toast.success(`Sent to ${sendToChatSelectedIds.length} chat${sendToChatSelectedIds.length > 1 ? 's' : ''}!`);
                    setShowSendToChatModal(false);
                    setMediaToSendToChat(null);
                    setSendToChatSelectedIds([]);
                  } catch (err) {
                    console.error("Failed to send to chats:", err);
                    toast.error("Failed to send media");
                  } finally {
                    setIsSendingToChats(false);
                  }
                }}
                className="px-6 py-2.5 rounded-full bg-pink-600 hover:bg-pink-500 disabled:opacity-50 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-pink-600/30 transition-all scale-105"
              >
                {isSendingToChats ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{isSendingToChats ? "Sending..." : "Send to Chats"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Fullscreen Story Viewer Modal */}
      {activeViewerStack && activeViewerStack.items.length > 0 && (() => {
        const currentItem = activeViewerStack.items[activeStatusIndex];
        if (!currentItem) return null;

        const isOwner = currentItem.userId === user.uid;

        return (
          <div 
            onMouseDown={() => setIsStatusPaused(true)}
            onMouseUp={() => setIsStatusPaused(false)}
            onTouchStart={() => setIsStatusPaused(true)}
            onTouchEnd={() => setIsStatusPaused(false)}
            className="fixed inset-0 z-[100000] bg-black flex flex-col justify-between p-4 animate-fade-in select-none"
          >
            {/* Top Progress Segment Bars */}
            <div className="w-full max-w-xl mx-auto flex gap-1.5 z-20 pt-2">
              {activeViewerStack.items.map((item, idx) => {
                const isPast = idx < activeStatusIndex;
                const isActive = idx === activeStatusIndex;

                return (
                  <div key={item.id} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-white transition-none"
                      style={{
                        width: isPast ? '100%' : isActive ? `${statusProgress}%` : '0%'
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Header User Info */}
            <div className="w-full max-w-xl mx-auto flex items-center justify-between z-20 pt-3">
              <div className="flex items-center gap-3">
                <img src={activeViewerStack.userAvatar} className="w-10 h-10 rounded-full object-cover border border-white/20" />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm text-white leading-tight">{activeViewerStack.userNickname || activeViewerStack.userName}</p>
                    {currentItem.isViewOnce && (
                      <span className="px-2 py-0.5 rounded-full bg-pink-600 border border-pink-400 text-white font-extrabold text-[10px] flex items-center gap-1 shadow-md shadow-pink-600/30">
                        <ViewOnceIcon className="w-3 h-3 text-white" active={true} />
                        <span>View Once</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-400">{formatRelativeTime(currentItem.createdAt)} • Disappears in 24h</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isOwner && (
                  <button
                    onClick={() => handleDeleteStatus(currentItem)}
                    className="p-2 rounded-full bg-red-600/20 text-red-400 hover:bg-red-600 hover:text-white transition-all"
                    title="Delete Status"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setActiveViewerStack(null)}
                  className="p-2 rounded-full bg-black/60 text-white hover:bg-white/20 transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Main Content Render Area with Left/Right Navigation Taps and 0ms Instant Slide Transitions */}
            <div className="relative w-full sm:max-w-xl mx-auto flex-1 flex items-center justify-center my-0 sm:my-4 overflow-hidden rounded-none sm:rounded-3xl bg-black">
              {/* Tap Left to Go Back */}
              <div 
                onClick={() => {
                  if (activeStatusIndex > 0) {
                    setStatusProgress(0);
                    setActiveStatusIndex(prev => prev - 1);
                  }
                }}
                className="absolute left-0 top-0 bottom-0 w-1/3 z-30 cursor-pointer"
              />

              {/* Tap Right to Go Next */}
              <div 
                onClick={() => {
                  setStatusProgress(0);
                  if (activeStatusIndex < activeViewerStack.items.length - 1) {
                    setActiveStatusIndex(prev => prev + 1);
                  } else {
                    setActiveViewerStack(null);
                  }
                }}
                className="absolute right-0 top-0 bottom-0 w-1/3 z-30 cursor-pointer"
              />

              {/* Render all items in stack simultaneously for 0ms instant transitions */}
              {activeViewerStack.items.map((item, idx) => {
                const isActive = idx === activeStatusIndex;

                return (
                  <div
                    key={item.id}
                    className={`absolute inset-0 transition-opacity duration-150 flex items-center justify-center ${
                      isActive ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
                    }`}
                  >
                    {item.type === 'text' && (
                      <div className={`w-full h-full bg-gradient-to-br ${item.bgColor || 'from-pink-600 to-purple-800'} flex items-center justify-center p-8 text-center rounded-3xl shadow-2xl`}>
                        <p className={`text-white font-black text-3xl md:text-4xl leading-snug drop-shadow-lg ${item.fontStyle || 'font-sans'}`}>
                          {item.text}
                        </p>
                      </div>
                    )}

                    {item.type === 'image' && (
                      <div className="relative w-full h-full flex items-center justify-center bg-black">
                        <img 
                          src={item.mediaUrl} 
                          loading="eager"
                          className="max-w-full max-h-full object-contain rounded-2xl" 
                        />
                        {item.caption && (
                          <div className="absolute bottom-4 inset-x-4 p-3 rounded-2xl bg-black/60 backdrop-blur-md text-white text-sm text-center z-20">
                            {item.caption}
                          </div>
                        )}
                      </div>
                    )}

                    {item.type === 'video' && (
                      <StatusVideoPlayer 
                        src={item.mediaUrl} 
                        isActive={isActive} 
                        caption={item.caption} 
                        onProgress={(pct) => setStatusProgress(pct)}
                        onEnded={() => {
                          setStatusProgress(0);
                          if (activeStatusIndex < activeViewerStack.items.length - 1) {
                            setActiveStatusIndex(prev => prev + 1);
                          } else {
                            setActiveViewerStack(null);
                          }
                        }}
                      />
                    )}

                    {item.type === 'audio' && (
                      <div className="w-full max-w-md mx-auto p-4">
                        <StatusAudioWaveformPlayer 
                          audioUrl={item.mediaUrl || ''} 
                          isActive={isActive}
                          caption={item.caption}
                          onProgress={(pct) => setStatusProgress(pct)}
                          onEnded={() => {
                            setStatusProgress(0);
                            if (activeStatusIndex < activeViewerStack.items.length - 1) {
                              setActiveStatusIndex(prev => prev + 1);
                            } else {
                              setActiveViewerStack(null);
                            }
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bottom Bar: Owner Viewers Drawer OR Viewer Reply Box */}
            <div className="w-full max-w-xl mx-auto z-20 pb-2">
              {isOwner ? (
                <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-3">
                  {(() => {
                    const otherViewers = (currentItem.viewerProfiles || []).filter(v => v.uid !== currentItem.userId);

                    return (
                      <>
                        <button 
                          onClick={() => setShowViewersList(prev => !prev)}
                          className="w-full flex items-center justify-between text-xs font-bold text-zinc-200"
                        >
                          <span className="flex items-center gap-1.5">
                            <Eye className="w-4 h-4 text-emerald-400" />
                            Viewed by {otherViewers.length} {otherViewers.length === 1 ? 'person' : 'people'}
                          </span>
                          <span className="text-[10px] text-pink-400 uppercase tracking-wider">
                            {showViewersList ? 'Hide List' : 'View List'}
                          </span>
                        </button>

                        {showViewersList && (
                          <div className="mt-3 pt-3 border-t border-white/10 max-h-40 overflow-y-auto space-y-2 no-scrollbar">
                            {otherViewers.length === 0 ? (
                              <p className="text-xs text-zinc-400 italic">No views yet</p>
                            ) : (
                              otherViewers.map((v, i) => (
                                <div key={i} className="flex items-center justify-between text-xs">
                                  <span className="font-medium text-zinc-300">{v.name}</span>
                                  <span className="text-[10px] text-zinc-400">{formatRelativeTime(v.viewedAt)}</span>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              ) : (
                <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-2">
                  <input
                    type="text"
                    placeholder="Reply to status..."
                    value={statusReplyText}
                    onChange={(e) => setStatusReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleReplyToStatus(currentItem, statusReplyText);
                    }}
                    className="flex-1 bg-transparent border-none focus:outline-none text-xs text-white placeholder-zinc-400 px-2"
                  />
                  <button
                    onClick={() => handleReplyToStatus(currentItem, statusReplyText)}
                    className="p-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold transition-all"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

const FullscreenViewer = ({ 
  media, 
  messages = [],
  user,
  onClose,
  onReply,
  onForward,
  onDelete,
  onShowInChat,
  onReaction,
  onShowAllMedia,
  onEditMedia
}: { 
  media: { url: string; type: 'image' | 'video'; caption?: string; message?: any }; 
  messages?: any[];
  user?: any;
  onClose: () => void;
  onReply?: (msg: any) => void;
  onForward?: (msg: any) => void;
  onDelete?: (msg: any) => void;
  onShowInChat?: (msgId: string) => void;
  onReaction?: (msg: any, emoji: string) => void;
  onShowAllMedia?: () => void;
  onEditMedia?: (url: string, caption?: string) => void;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const toggleSpeed = (e: React.MouseEvent) => {
    e.stopPropagation();
    const speeds = [1, 1.5, 2, 2.5, 3];
    const currentIndex = speeds.indexOf(playbackSpeed);
    const nextSpeed = speeds[(currentIndex + 1) % speeds.length];
    setPlaybackSpeed(nextSpeed);
    if (videoRef.current) {
      videoRef.current.playbackRate = nextSpeed;
    }
  };

  const updateVideoMetrics = () => {
    if (videoRef.current) {
      const v = videoRef.current;
      setCurrentTime(v.currentTime || 0);
      let d = v.duration;
      if (!isFinite(d) || isNaN(d) || d <= 0) {
        try {
          if (v.seekable && v.seekable.length > 0) {
            const end = v.seekable.end(v.seekable.length - 1);
            if (isFinite(end) && !isNaN(end) && end > 0) {
              d = end;
            }
          }
        } catch (e) {}
      }
      if (isFinite(d) && !isNaN(d) && d > 0) {
        setDuration(d);
      }
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (videoRef.current && isFinite(time)) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const matchedMsg = messages.find(m => 
    (media.message?.id && m.id === media.message.id) ||
    (media.url && m.mediaUrl && (m.mediaUrl === media.url || m.mediaUrl.includes(media.url) || media.url.includes(m.mediaUrl)))
  );

  const activeMsg = matchedMsg || media.message || {
    id: 'temp',
    mediaUrl: media.url,
    mediaType: media.type,
    content: media.caption || ''
  };

  const [localReactions, setLocalReactions] = useState<Record<string, string>>(activeMsg.reactions || {});

  useEffect(() => {
    if (activeMsg.reactions) {
      setLocalReactions(activeMsg.reactions);
    }
  }, [JSON.stringify(activeMsg.reactions || {})]);

  const handleSelectEmoji = (emoji: string) => {
    const updated = { ...(localReactions || {}) };
    if (user?.uid) {
      const currentReaction = updated[user.uid];
      if (currentReaction && (currentReaction === emoji || emoji === 'REMOVE')) {
        delete updated[user.uid];
      } else {
        updated[user.uid] = emoji;
      }
    }
    setLocalReactions(updated);
    if (onReaction) onReaction(activeMsg, emoji);
    setShowEmojiPicker(false);
  };

  useEffect(() => {
    if (!showEmojiPicker) return;
    const handleOutsideClick = () => setShowEmojiPicker(false);
    const timer = setTimeout(() => {
      window.addEventListener('click', handleOutsideClick);
      window.addEventListener('touchstart', handleOutsideClick);
    }, 50);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('click', handleOutsideClick);
      window.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [showEmojiPicker]);

  const handleShareExternal = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: media.caption || 'Shared Media',
          text: media.caption || 'Check out this media',
          url: media.url
        });
      } catch (e) {
        console.log("Share cancelled or failed:", e);
      }
    } else {
      try {
        await navigator.clipboard.writeText(media.url);
        toast.success("Media URL copied to clipboard!");
      } catch (err) {
        toast.error("Failed to copy link");
      }
    }
    setShowMoreMenu(false);
    if (onClose) onClose();
  };

  const handleSaveToDevice = () => {
    try {
      const link = document.createElement('a');
      link.href = media.url;
      link.download = `media_${Date.now()}.${media.type === 'image' ? 'jpg' : 'mp4'}`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Downloading media to device");
    } catch (err) {
      window.open(media.url, '_blank');
    }
    setShowMoreMenu(false);
    if (onClose) onClose();
  };

  return (
    <div 
      onClick={onClose}
      className="fixed inset-0 z-[100000] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-between p-4 animate-in fade-in duration-200 select-none"
    >
      {/* Top Bar Header */}
      <div className="w-full max-w-4xl flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <button 
            onClick={onClose}
            className="p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all focus:outline-none"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="text-left">
            <p className="text-xs font-bold text-white">{activeMsg.senderName || 'Media Viewer'}</p>
            {activeMsg.timestamp && (
              <p className="text-[10px] text-zinc-400">
                {new Date(activeMsg.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
              </p>
            )}
          </div>
        </div>

        {media.caption && (
          <p className="text-sm font-semibold text-zinc-200 max-w-xs truncate hidden sm:block">{media.caption}</p>
        )}

        {/* Top Right Actions: Reply, Forward, Download, Three-Dot Menu (Hidden for View Once media) */}
        <div className="flex items-center gap-2 relative">
          {activeMsg.isViewOnce ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-pink-600/20 border border-pink-500/40 text-pink-400 text-xs font-bold shadow-lg">
              <ViewOnceIcon className="w-4 h-4 text-pink-400" active={true} />
              <span>View Once</span>
            </div>
          ) : (
            <>
              <button
                onClick={() => onReply && onReply(activeMsg)}
                className="p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all"
                title="Reply"
              >
                <Reply className="w-5 h-5" />
              </button>

              <button
                onClick={() => onForward && onForward(activeMsg)}
                className="p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all"
                title="Forward"
              >
                <Forward className="w-5 h-5" />
              </button>

              <a 
                href={media.url} 
                download 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all"
                title="Download"
              >
                <Download className="w-5 h-5" />
              </a>

              {/* Three Dot Menu */}
              <div className="relative">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMoreMenu(!showMoreMenu);
                  }}
                  className="p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all"
                  title="More options"
                >
                  <MoreVertical className="w-5 h-5" />
                </button>

                {showMoreMenu && (
                  <div 
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 top-12 w-48 bg-[#1e222a] border border-white/10 rounded-2xl p-1.5 shadow-2xl z-50 flex flex-col gap-1 animate-in zoom-in-95 duration-100"
                  >
                    {/* 1. Edit (Images) */}
                    {media.type === 'image' && (
                      <button
                        onClick={() => {
                          if (onEditMedia) onEditMedia(media.url, media.caption);
                          setShowMoreMenu(false);
                        }}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-white/10 text-left transition-colors font-medium"
                      >
                        <Pencil className="w-3.5 h-3.5 text-blue-400" />
                        <span>Edit</span>
                      </button>
                    )}

                    {/* 2. Show in Chat */}
                    <button
                      onClick={() => {
                        if (onShowInChat && activeMsg.id !== 'temp') onShowInChat(activeMsg.id);
                        setShowMoreMenu(false);
                      }}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-white/10 text-left transition-colors font-medium"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-pink-400" />
                      <span>Show in Chat</span>
                    </button>

                    {/* 3. Share */}
                    <button
                      onClick={handleShareExternal}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-white/10 text-left transition-colors font-medium"
                    >
                      <Forward className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Share</span>
                    </button>

                    {/* 4. Save to Device */}
                    <button
                      onClick={handleSaveToDevice}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-white/10 text-left transition-colors font-medium"
                    >
                      <Download className="w-3.5 h-3.5 text-purple-400" />
                      <span>Save to Device</span>
                    </button>

                    {/* 5. Delete */}
                    <button
                      onClick={() => {
                        if (onDelete && activeMsg.id !== 'temp') onDelete(activeMsg);
                        setShowMoreMenu(false);
                      }}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-red-400 hover:bg-red-500/10 text-left transition-colors border-t border-white/5 mt-0.5 pt-2 font-medium"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-400" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Viewport */}
      <div className="w-full max-w-4xl flex-1 flex items-center justify-center my-auto relative overflow-hidden rounded-2xl">
        {media.type === 'image' ? (
          <img src={media.url} alt="Full view" className="max-w-full max-h-[75vh] object-contain rounded-xl" />
        ) : (
          <video 
            ref={videoRef}
            src={media.url}
            autoPlay
            playsInline
            onLoadedMetadata={(e) => {
              updateVideoMetrics();
              if (activeMsg?.videoTrim?.start && activeMsg.videoTrim.start > 0) {
                const v = e.currentTarget;
                if (v.duration && isFinite(v.duration)) {
                  v.currentTime = (activeMsg.videoTrim.start / 100) * v.duration;
                }
              }
            }}
            onTimeUpdate={(e) => {
              updateVideoMetrics();
              if (activeMsg?.videoTrim) {
                const v = e.currentTarget;
                if (!v.duration || !isFinite(v.duration)) return;
                const startTime = ((activeMsg.videoTrim.start || 0) / 100) * v.duration;
                const endTime = ((activeMsg.videoTrim.end || 100) / 100) * v.duration;
                if (v.currentTime < startTime || v.currentTime >= endTime) {
                  v.currentTime = startTime;
                }
              }
            }}
            onDurationChange={updateVideoMetrics}
            onEnded={() => setIsPlaying(false)}
            onClick={togglePlay}
            className="max-w-full max-h-[75vh] object-contain rounded-xl cursor-pointer"
          />
        )}
      </div>

      {/* Video Seek Bar, Player Controls & Bottom-Left Quick Reactions Icon Trigger */}
      <div className="w-full max-w-4xl flex flex-col gap-3 z-20">
        {/* Bottom Left Quick Emoji Reaction Icon Trigger & Active Reactions Display */}
        <div className="relative self-start flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowEmojiPicker(!showEmojiPicker);
            }}
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white shadow-xl flex items-center justify-center transition-all active:scale-95 border border-white/10"
            title="Add Reaction"
          >
            <Smile className="w-5 h-5 text-pink-400" />
          </button>

          {localReactions && Object.keys(localReactions).length > 0 && (
            <div 
              onClick={(e) => {
                e.stopPropagation();
                const userReaction = user?.uid ? localReactions[user.uid] : null;
                handleSelectEmoji(userReaction || 'REMOVE');
              }}
              className="flex items-center gap-1 bg-[#181a20]/90 border border-white/15 backdrop-blur-xl rounded-full px-3 py-1.5 shadow-xl cursor-pointer hover:scale-105 transition-all"
              title="Click to remove your reaction"
            >
              {Object.values(localReactions).slice(0, 4).map((emoji: any, idx: number) => (
                <span key={idx} className="text-sm">{emoji}</span>
              ))}
              {Object.keys(localReactions).length > 1 && (
                <span className="text-[10px] font-bold text-zinc-300 ml-1">
                  {Object.keys(localReactions).length}
                </span>
              )}
            </div>
          )}

          {showEmojiPicker && (
            <div 
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-12 left-0 bg-[#1c1f26] border border-white/10 rounded-full px-3 py-1.5 shadow-2xl flex items-center gap-1.5 z-50 animate-in zoom-in-95 duration-150"
            >
              {['👍', '❤️', '😂', '😮', '😢', '🙏'].map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleSelectEmoji(emoji)}
                  className="w-7 h-7 hover:scale-125 transition-transform flex items-center justify-center text-base"
                >
                  {emoji}
                </button>
              ))}

              <button
                type="button"
                onClick={() => handleSelectEmoji('REMOVE')}
                className="px-2 py-1 rounded-full bg-red-500/20 text-red-400 text-[10px] font-bold border border-red-500/30 hover:bg-red-500/30 transition-all ml-1 shrink-0"
                title="Remove Reaction"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        {media.type === 'video' && (() => {
          const trimStartPct = activeMsg?.videoTrim?.start || 0;
          const trimEndPct = activeMsg?.videoTrim?.end || 100;
          const startTime = (trimStartPct / 100) * duration;
          const endTime = (trimEndPct / 100) * duration;
          const effectiveDuration = duration > 0 ? Math.max(0.1, endTime - startTime) : 1;
          const effectiveCurrentTime = duration > 0 ? Math.min(effectiveDuration, Math.max(0, currentTime - startTime)) : 0;
          const progressPercent = duration > 0 ? Math.min(100, Math.max(0, (effectiveCurrentTime / effectiveDuration) * 100)) : 0;

          return (
            <div className="w-full bg-zinc-900/90 border border-white/10 backdrop-blur-xl rounded-2xl p-3 px-4 flex flex-col gap-2 shadow-2xl">
              <div className="flex items-center gap-3 w-full">
                <button 
                  type="button"
                  onClick={togglePlay}
                  className="p-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white transition-all shrink-0 active:scale-95 shadow-md shadow-pink-600/30"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                </button>
                
                <div className="flex-1 flex items-center min-w-0">
                  <input 
                    type="range"
                    min={0}
                    max={effectiveDuration}
                    step={0.01}
                    value={effectiveCurrentTime}
                    onChange={(e) => {
                      const seekOffset = parseFloat(e.target.value);
                      const realSeekTime = startTime + seekOffset;
                      if (videoRef.current && isFinite(realSeekTime)) {
                        videoRef.current.currentTime = realSeekTime;
                        setCurrentTime(realSeekTime);
                      }
                    }}
                    style={{
                      background: `linear-gradient(to right, #ec4899 0%, #ec4899 ${progressPercent}%, rgba(255, 255, 255, 0.2) ${progressPercent}%, rgba(255, 255, 255, 0.2) 100%)`
                    }}
                    className="w-full appearance-none cursor-pointer h-2 rounded-full focus:outline-none transition-all accent-pink-500"
                  />
                </div>

                {/* Speed Pill Button (1.0x to 3.0x) */}
                <button
                  type="button"
                  onClick={toggleSpeed}
                  className="px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-black text-pink-400 border border-white/10 transition-all shrink-0 active:scale-95"
                  title="Speed Control (1.0x - 3.0x)"
                >
                  {playbackSpeed.toFixed(1)}x
                </button>

                <span className="text-xs font-bold text-zinc-300 tabular-nums shrink-0 bg-white/10 px-2.5 py-1 rounded-lg border border-white/10">
                  {formatVNTime(Math.floor(effectiveCurrentTime))} / {duration > 0 ? formatVNTime(Math.floor(effectiveDuration)) : '0:00'}
                </span>
              </div>
            </div>
          );
        })()}
      </div>

    </div>
  );
};

const ViewOnceAudioModal = ({
  media,
  onClose
}: {
  media: { url: string; duration?: number; message?: any };
  onClose: () => void;
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(media.duration || 0);

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play().catch(console.error);
        setIsPlaying(true);
      }
    }
  };

  const handleClose = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[150] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-between p-6 animate-in fade-in duration-200 select-none">
      {/* Top Header Bar */}
      <div className="w-full max-w-lg flex items-center justify-between z-20">
        <button 
          type="button"
          onClick={handleClose}
          className="p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all focus:outline-none"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-pink-600/20 border border-pink-500/40 text-pink-400 text-xs font-bold shadow-lg">
          <ViewOnceIcon className="w-4 h-4 text-pink-400" active={true} />
          <span>View Once Voice Note</span>
        </div>
      </div>

      {/* Center Player Card */}
      <div className="w-full max-w-md bg-[#181a20] border border-white/10 rounded-3xl p-6 shadow-2xl flex flex-col items-center gap-6 my-auto">
        <audio 
          ref={audioRef} 
          src={media.url} 
          autoPlay 
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || media.duration || 0)}
          onEnded={() => setIsPlaying(false)}
        />

        {/* Animated Waveform Player */}
        <div className="flex items-center gap-1.5 h-16 w-full justify-center">
          {[8, 14, 20, 26, 32, 24, 16, 28, 36, 22, 14, 26, 32, 20, 12, 24, 18, 28, 22, 14].map((h, i) => (
            <div 
              key={i}
              className={`w-1.5 rounded-full transition-all duration-150 ${
                isPlaying ? 'bg-pink-500 animate-pulse' : 'bg-zinc-600'
              }`}
              style={{ height: isPlaying ? `${Math.max(8, (h * Math.random()) + 10)}px` : `${h}px` }}
            />
          ))}
        </div>

        {/* Interactive Seek Bar */}
        <div className="w-full flex flex-col gap-1.5 px-2">
          <input 
            type="range" 
            min={0} 
            max={duration || 1} 
            step={0.01} 
            value={currentTime} 
            onChange={(e) => {
              const seekTime = parseFloat(e.target.value);
              if (audioRef.current && isFinite(seekTime)) {
                audioRef.current.currentTime = seekTime;
                setCurrentTime(seekTime);
              }
            }}
            style={{
              background: `linear-gradient(to right, #ec4899 0%, #ec4899 ${(duration > 0 ? (currentTime / duration) * 100 : 0)}%, rgba(255, 255, 255, 0.15) ${(duration > 0 ? (currentTime / duration) * 100 : 0)}%, rgba(255, 255, 255, 0.15) 100%)`
            }}
            className="w-full appearance-none cursor-pointer h-2 rounded-full focus:outline-none transition-all accent-pink-500"
          />
          <div className="flex justify-between items-center text-xs font-semibold text-zinc-400 tabular-nums">
            <span>{formatVNTime(Math.floor(currentTime))}</span>
            <span>{formatVNTime(Math.floor(duration))}</span>
          </div>
        </div>

        {/* Time Display */}
        <div className="text-center">
          <p className="text-xs text-zinc-400 font-medium">
            Closing this window will mark this voice message as opened.
          </p>
        </div>

        {/* Controls Bar */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={togglePlay}
            className="w-14 h-14 rounded-full bg-pink-600 hover:bg-pink-700 text-white flex items-center justify-center transition-all shadow-xl shadow-pink-600/30 active:scale-95"
          >
            {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
          </button>
        </div>
      </div>

      {/* Bottom Action */}
      <button
        type="button"
        onClick={handleClose}
        className="w-full max-w-xs py-3 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm shadow-xl transition-all active:scale-95 mb-4"
      >
        Done & Close
      </button>
    </div>
  );
};