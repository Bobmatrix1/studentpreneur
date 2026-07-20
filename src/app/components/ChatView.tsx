import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { 
  MessageCircle, Send, Paperclip, Mic, Image as ImageIcon, Video as VideoIcon, 
  File as FileIcon, Search, Users, Shield, Plus, Lock, Unlock, Play, Pause, 
  Square, Check, CheckCheck, Activity, Eye, EyeOff, ArrowLeft, MoreVertical, 
  LogOut, PlusCircle, Trash2, X, Info, Settings, Radio, Smile, Keyboard, Camera, RotateCcw, Crop, Download, Reply, Forward, Copy, Pin, ShieldAlert, Ban, ChevronDown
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
import { uploadToCloudflare } from '../../utils/upload';

interface ChatViewProps {
  user: any;
  onUserClick: (userId: string) => void;
  preSelectedUserId?: string | null;
  onClearSelection?: () => void;
}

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

const formatBytes = (bytes: number, decimals = 2) => {
  if (!bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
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

interface EmojiItem {
  char: string;
  tags: string;
  category: string;
}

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
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContextClass) return;
        const audioContext = new AudioContextClass();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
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
          <div className="flex items-center gap-1 opacity-70">
            <span className="text-[8px] text-zinc-500 font-semibold">
              {timestamp ? formatMessageTime(timestamp) : ''}
            </span>
            {isOwn && (
              isOnlineHidden || (readBy && readBy.length > 1) ? (
                <CheckCheck className="w-3 h-3 text-zinc-500 shrink-0" />
              ) : (
                <CheckCheck className="w-3 h-3 text-pink-500 shrink-0" />
              )
            )}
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

const formatVNTime = (sec: number) => {
  const mins = Math.floor(sec / 60);
  const secs = sec % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const isAudioMessage = (content: string) => {
  if (!content) return false;
  return content.includes('Voice message') || content === 'Sent a audio' || content.includes('🎙️');
};

const getAudioDurationString = (content: string) => {
  if (!content) return '';
  const match = content.match(/\(([^)]+)\)/);
  return match ? match[1] : '';
};

export default function ChatView({ user, onUserClick, preSelectedUserId, onClearSelection }: ChatViewProps) {
  // Current user's profile settings
  const [currentUserProfile, setCurrentUserProfile] = useState<any>(null);
  
  // Lists
  const [friends, setFriends] = useState<any[]>([]);
  const [chats, setChats] = useState<any[]>([]);
  const [selectedChat, setSelectedChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [currentlyPlayingSrc, setCurrentlyPlayingSrc] = useState<string | null>(null);
  
  // UI states
  const [activeTab, setActiveTab] = useState<'all' | 'friends' | 'groups' | 'communities'>('all');
  const [searchText, setSearchText] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [loadingChats, setLoadingChats] = useState(true);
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
  const [selectedMessages, setSelectedMessages] = useState<any[]>([]);
  const [quickReactionMessageId, setQuickReactionMessageId] = useState<string | null>(null);
  const [showMediaCaptionEmojiPicker, setShowMediaCaptionEmojiPicker] = useState<boolean>(false);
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
    setShowCameraModal(false);
    setCapturedMedia(null);
    setMediaCaption('');
    stopCameraStream();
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
        setVideoDuration(prev => prev + 1);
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
      const trimMeta = (type === 'video' && (videoTrim.start > 0 || videoTrim.end < 100)) ? { videoTrim: { start: videoTrim.start, end: videoTrim.end } } : {};
      closeCameraModal();
      setSelectedMessageForAction(null);

      const docRef = await sendMessage(
        caption, 
        type, 
        targetUrl,
        trimMeta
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

  // 2. Fetch friends list (mutual follows)
  useEffect(() => {
    const followingQuery = query(collection(db, "follows"), where("followerId", "==", user.uid));
    const followersQuery = query(collection(db, "follows"), where("followedId", "==", user.uid));

    const unsubFollows = onSnapshot(followingQuery, (followingSnap) => {
      const followingIds = new Set(followingSnap.docs.map(d => d.data().followedId));

      const unsubFollowers = onSnapshot(followersQuery, async (followersSnap) => {
        const followerIds = followersSnap.docs.map(d => d.data().followerId);
        const mutualList = followerIds.filter(id => followingIds.has(id));

        if (mutualList.length === 0) {
          setFriends([]);
          return;
        }

        // Fetch users matching mutualList
        const usersQuery = query(collection(db, "users"), where(documentId(), "in", mutualList.slice(0, 10))); // query batch limit 10
        const usersSnap = await getDocs(usersQuery);
        setFriends(usersSnap.docs.map(d => ({ id: d.id, ...d.data() })));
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

  // 4. Fetch Active chats (where members contains user.uid)
  useEffect(() => {
    const chatsQuery = query(
      collection(db, "chats"),
      where("members", "array-contains", user.uid),
      orderBy("lastMessage.timestamp", "desc")
    );

    const unsubChats = onSnapshot(chatsQuery, (snapshot) => {
      const chatList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Instantly render chat list using available local data
      const immediateChats = chatList.map((chat: any) => {
        if (chat.type === 'private') {
          const otherUserId = chat.members.find((mId: string) => mId !== user.uid);
          if (otherUserId) {
            const otherUserObj = friends.find(f => f.id === otherUserId);
            return {
              ...chat,
              name: otherUserObj?.name || chat.name || 'User',
              avatar: otherUserObj?.profileUrl || chat.avatar || '',
              otherUser: otherUserObj || chat.otherUser
            };
          }
        }
        return chat;
      });

      setChats(immediateChats);
      setLoadingChats(false);

      // Asynchronously resolve recipient details without blocking the UI
      Promise.all(chatList.map(async (chat: any) => {
        if (chat.type === 'private') {
          const otherUserId = chat.members.find((mId: string) => mId !== user.uid);
          if (otherUserId) {
            let otherUserObj = friends.find(f => f.id === otherUserId);
            if (!otherUserObj) {
              try {
                const uDoc = await getDoc(doc(db, "users", otherUserId));
                if (uDoc.exists()) {
                  otherUserObj = { id: uDoc.id, ...uDoc.data() };
                }
              } catch (e) {
                // Ignore fallback error
              }
            }
            return {
              ...chat,
              name: otherUserObj?.name || chat.name || 'User',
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

  // 6. Listen to selected chat messages with limitToLast smart pagination
  useEffect(() => {
    if (!selectedChat) {
      setMessages([]);
      return;
    }

    setLoadingMessages(true);
    const messagesQuery = query(
      collection(db, "chats", selectedChat.id, "messages"),
      orderBy("timestamp", "asc"),
      limitToLast(messageLimit)
    );

    const unsubMessages = onSnapshot(messagesQuery, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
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

  // Handle active status toggle
  const toggleActiveStatus = async () => {
    const nextStatus = !currentUserProfile?.showActiveStatus;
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
    if (currentUserProfile?.showActiveStatus === false) return false;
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
        avatar: '',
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
      setSelectedFriendsForCreate([]);
      setShowCreateModal(null);
      setMobileView('chat');
      toast.success(`${type === 'group' ? 'Group' : 'Community'} created successfully!`);
    } catch (e) {
      toast.error("Failed to create conversation");
    }
  };

  // Send message helper
  const sendMessage = async (content: string, mediaType: 'text' | 'image' | 'video' | 'audio' | 'file' = 'text', mediaUrl = '', fileMeta?: any) => {
    if (!selectedChat) return;

    try {
      const replyData = replyToMessage ? {
        replyTo: {
          id: replyToMessage.id,
          senderName: replyToMessage.senderName || 'User',
          content: replyToMessage.content,
          mediaType: replyToMessage.mediaType || 'text'
        }
      } : {};

      const messageData = {
        senderId: user.uid,
        senderName: user.name,
        senderAvatar: user.profileUrl || '',
        content,
        mediaType,
        mediaUrl,
        timestamp: new Date().toISOString(),
        readBy: [user.uid],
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
          timestamp: new Date().toISOString(),
          senderId: user.uid
        },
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
      for (const targetChatId of targetChatIds) {
        const targetChat = chats.find(c => c.id === targetChatId);
        if (!targetChat) continue;

        const forwardData = {
          senderId: user.uid,
          senderName: user.name,
          senderAvatar: user.profileUrl || '',
          content: forwardMessage.content,
          mediaType: forwardMessage.mediaType || 'text',
          mediaUrl: forwardMessage.mediaUrl || '',
          fileName: forwardMessage.fileName || '',
          fileSize: forwardMessage.fileSize || '',
          duration: forwardMessage.duration || 0,
          timestamp: new Date().toISOString(),
          readBy: [user.uid],
          isForwarded: true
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
          lastMessage: {
            content: forwardMessage.content || `Forwarded ${forwardMessage.mediaType || 'message'}`,
            timestamp: forwardData.timestamp,
            senderId: user.uid
          },
          ...incrementObj
        });
      }

      toast.success(`Forwarded to ${targetChatIds.length} chat${targetChatIds.length > 1 ? 's' : ''}`);
      setForwardMessage(null);
      setSelectedForwardChatIds([]);
    } catch (err) {
      console.error("Forward message error:", err);
      toast.error("Failed to forward message");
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
          const docRef = await sendMessage('Voice message', 'audio', localUrl, { duration: durationSec });
          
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
      toast.error("Original message is further up in history");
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

    try {
      await updateDoc(doc(db, "chats", selectedChat.id), {
        members: arrayUnion(...selectedIds)
      });
      toast.success("Members added!");
      setShowAddMembersModal(false);
    } catch (e) {
      toast.error("Failed to add members");
    }
  };

  return (
    <div className="h-full flex bg-[#0c0d0f] text-zinc-100 overflow-hidden relative font-sans">
      
      {/* LEFT PANEL: Chat threads / lists */}
      <div className={`w-full md:w-96 border-r border-white/5 flex flex-col shrink-0 transition-all duration-300 ${
        mobileView === 'chat' ? 'hidden md:flex' : 'flex'
      } bg-[#111317]/40 backdrop-blur-2xl`}>
        
        {/* Header */}
        <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <img 
              src={currentUserProfile?.profileUrl || user.profileUrl || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`} 
              alt={currentUserProfile?.name || user.name} 
              className="w-10 h-10 rounded-full border border-pink-500/20 object-cover"
            />
            <div className="leading-tight">
              <p className="font-bold text-sm text-zinc-100">{currentUserProfile?.name || user.name}</p>
              <button 
                onClick={toggleActiveStatus}
                className="flex items-center gap-1.5 mt-0.5 text-[10px] uppercase font-black tracking-widest text-zinc-400 hover:text-white transition-colors"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${currentUserProfile?.showActiveStatus ? 'bg-green-500' : 'bg-zinc-600'}`} />
                {currentUserProfile?.showActiveStatus ? 'Status: Visible' : 'Status: Hidden'}
              </button>
            </div>
          </div>
          
          <div className="flex gap-1.5">
            <button 
              onClick={() => setShowNewChatModal(true)} 
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/5 text-zinc-300 hover:text-white transition-all active:scale-95"
              title="New Chat / Conversation"
            >
              <Plus className="w-4 h-4" />
            </button>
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

        {/* Tabs */}
        <div className="flex px-3 py-2 gap-1 border-b border-white/5 overflow-x-auto select-none no-scrollbar">
          {(['all', 'friends', 'groups', 'communities'] as const).map(tab => (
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

        {/* Thread List */}
        <div className="flex-1 overflow-y-auto divide-y divide-white/5 no-scrollbar">
          {loadingChats ? (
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
              const unreadCount = chat[`unreadCount_${user.uid}`] || 0;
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
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-zinc-700 to-zinc-800 border border-white/5 flex items-center justify-center">
                        <Users className="w-5 h-5 text-zinc-400" />
                      </div>
                    )}
                    {/* Online status indicator */}
                    {online && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#121318]" />
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 text-left min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 min-w-0">
                        <p className="text-zinc-200 font-bold text-sm truncate">{chat.name}</p>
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
                      <span className="text-[9px] text-zinc-500">
                        {chat.lastMessage?.timestamp 
                          ? new Date(chat.lastMessage.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
                          : ''}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-1">
                      <div className="text-xs flex items-center gap-1.5 min-w-0 pr-4">
                        {(() => {
                          const content = chat.lastMessage?.content || '';
                          const isDeletedMsg = content === 'This message was deleted' || content === 'You deleted this message' || chat.lastMessage?.isDeleted;
                          const isVideoMsg = content === 'Sent a video' || content.startsWith('📹') || chat.lastMessage?.mediaType === 'video';
                          const isImageMsg = content === 'Sent a photo' || content === 'Sent a image' || content.startsWith('📷') || chat.lastMessage?.mediaType === 'image';
                          const isAudioMsg = isAudioMessage(content) || chat.lastMessage?.mediaType === 'audio';
                          const isFileMsg = chat.lastMessage?.mediaType === 'file';

                          const senderPrefix = chat.lastMessage?.senderId === user.uid ? 'You: ' : '';
                          const textStyle = unreadCount > 0 ? 'text-pink-500 font-bold' : 'text-zinc-400';

                          if (isDeletedMsg) {
                            return (
                              <div className="flex items-center gap-1 text-zinc-500 italic text-xs min-w-0">
                                <Ban className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                                <span className="truncate">
                                  {content === 'You deleted this message' || chat.lastMessage?.senderId === user.uid ? 'You deleted this message' : 'This message was deleted'}
                                </span>
                              </div>
                            );
                          }

                          if (isVideoMsg) {
                            const customCaption = (content && content !== 'Sent a video') ? content : '';
                            return (
                              <div className={`flex items-center gap-1.5 min-w-0 ${textStyle}`}>
                                {senderPrefix && <span className="shrink-0 text-zinc-500 font-normal">{senderPrefix}</span>}
                                <VideoIcon className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                                {customCaption && <span className="truncate">{customCaption}</span>}
                              </div>
                            );
                          }

                          if (isImageMsg) {
                            const customCaption = (content && content !== 'Sent a photo' && content !== 'Sent a image') ? content : '';
                            return (
                              <div className={`flex items-center gap-1.5 min-w-0 ${textStyle}`}>
                                {senderPrefix && <span className="shrink-0 text-zinc-500 font-normal">{senderPrefix}</span>}
                                <ImageIcon className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                                {customCaption && <span className="truncate">{customCaption}</span>}
                              </div>
                            );
                          }

                          if (isAudioMsg) {
                            return (
                              <div className={`flex items-center gap-1.5 min-w-0 ${textStyle}`}>
                                {senderPrefix && <span className="shrink-0 text-zinc-500 font-normal">{senderPrefix}</span>}
                                <Mic className="w-3.5 h-3.5 text-pink-400 shrink-0" />
                                <span className="truncate">Voice message</span>
                                {getAudioDurationString(content) ? (
                                  <span className={`${unreadCount > 0 ? 'text-pink-400' : 'text-zinc-500'} scale-95 shrink-0 font-normal ml-0.5`}>
                                    ({getAudioDurationString(content)})
                                  </span>
                                ) : null}
                              </div>
                            );
                          }

                          if (isFileMsg) {
                            return (
                              <div className={`flex items-center gap-1.5 min-w-0 ${textStyle}`}>
                                {senderPrefix && <span className="shrink-0 text-zinc-500 font-normal">{senderPrefix}</span>}
                                <FileIcon className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                                <span className="truncate">{content || 'Document'}</span>
                              </div>
                            );
                          }

                          return (
                            <div className={`min-w-0 flex items-center gap-1 ${textStyle}`}>
                              {senderPrefix && <span className="shrink-0 text-zinc-500 font-normal">{senderPrefix}</span>}
                              <span className="truncate">{content || 'No messages yet'}</span>
                            </div>
                          );
                        })()}
                      </div>
                      
                      {/* Unread count badge */}
                      {unreadCount > 0 && (
                        <span className="h-5 min-w-5 px-1.5 flex items-center justify-center bg-pink-600 text-white text-[9px] font-black rounded-full shadow-lg shadow-pink-600/30">
                          {unreadCount}
                        </span>
                      )}
                    </div>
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
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-zinc-700 to-zinc-800 border border-white/5 flex items-center justify-center">
                      <Users className="w-4 h-4 text-zinc-400" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="leading-tight min-w-0">
                  <div className="flex items-center gap-1.5 cursor-pointer" onClick={() => setShowInfoDrawer(true)}>
                    <p className="text-zinc-100 font-bold text-sm truncate hover:text-pink-500 transition-colors">{selectedChat.name}</p>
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
                  onClick={() => setShowInfoDrawer(true)} 
                  className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center border border-white/5 text-zinc-400 hover:text-white transition-all active:scale-95"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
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

            {/* Message Area */}
            <div 
              ref={chatScrollContainerRef}
              onScroll={handleChatScroll}
              className={`flex-1 overflow-y-auto p-4 space-y-4 bg-radial-gradient from-zinc-900 to-black no-scrollbar relative transition-opacity duration-150 ${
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
                  {messages.filter(m => !m.deletedFor?.includes(user.uid)).map((message, idx, arr) => {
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
                  return (
                    <div key={message.id || idx} className="space-y-3">
                      {/* WhatsApp Date Section Header (Visible while scrolling, fades out when idle) */}
                      {showDateHeader && (
                        <div className={`flex justify-center my-3 select-none sticky top-2 z-30 pointer-events-none transition-all duration-300 ${
                          isScrollingChat ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-1'
                        }`}>
                          <span className="bg-[#1c1f26]/95 backdrop-blur-xl border border-white/15 text-zinc-200 text-[10px] font-bold px-3 py-1 rounded-full shadow-2xl">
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
                        isSelectedForAction ? 'bg-pink-600/15 -mx-4 px-4 py-1.5 border-l-4 border-pink-500' : ''
                      }`}
                    >
                      <div className={`max-w-[85%] sm:max-w-[75%] lg:max-w-md relative ${
                        isSingleEmojiMsg
                          ? 'bg-transparent border-none shadow-none p-1 pr-1'
                          : `${isTextOnly ? 'px-2.5 py-1.5 min-w-[70px]' : isAudio ? 'px-3 py-2 pb-1.5' : (message.mediaType === 'image' || message.mediaType === 'video') ? 'p-1' : 'p-2.5'} border ${
                              isOwn 
                                ? 'bg-gradient-to-r from-pink-600/20 to-purple-600/20 border-pink-500/20 text-white rounded-2xl rounded-tr-none shadow-xl' 
                                : 'bg-white/5 backdrop-blur-md border-white/5 text-white rounded-2xl rounded-tl-none shadow-xl'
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
                            <p className="text-[10px] font-bold text-pink-500 uppercase tracking-wider">
                              {message.senderName || 'Anonymous'}
                            </p>
                          )}
                          {(chats.find(c => c.id === selectedChat.id)?.pinnedMessageId || selectedChat.pinnedMessageId) === message.id && (
                            <div className="flex items-center gap-1 text-[10px] text-pink-400 font-bold ml-auto bg-pink-500/10 px-1.5 py-0.5 rounded-full border border-pink-500/20">
                              <Pin className="w-3 h-3 text-pink-400 fill-current rotate-45" />
                              <span>Pinned</span>
                            </div>
                          )}
                        </div>

                        {/* Message Content or Deleted Placeholder */}
                        {message.isDeleted ? (
                          <div className="flex items-center gap-1.5 text-zinc-400 italic text-xs py-0.5">
                            <Ban className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                            <span>This message was deleted</span>
                          </div>
                        ) : (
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
                                        isOnlineHidden || isRead ? (
                                          <CheckCheck className="w-3 h-3 text-zinc-400" />
                                        ) : (
                                          <CheckCheck className="w-3 h-3 text-pink-500" />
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
                                        (isOnlineHidden || !isRead) ? (
                                          <CheckCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" title="Delivered" />
                                        ) : (
                                          <CheckCheck className="w-3.5 h-3.5 text-pink-500 shrink-0" title="Read" />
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
                              (isOnlineHidden || !isRead) ? (
                                <CheckCheck className="w-3.5 h-3.5 text-zinc-400 shrink-0" title="Delivered" />
                              ) : (
                                <CheckCheck className="w-3.5 h-3.5 text-pink-500 shrink-0" title="Read" />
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
            <div className={`p-4 border-t border-white/5 bg-[#111317]/50 backdrop-blur-md relative z-10 transition-all duration-200 ${
              showEmojiPicker ? 'pb-[296px] md:pb-4' : 'pb-4'
            }`}>
              {canPostMessage ? (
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

                      {/* Center: Live Waveforms (Pulsing bars) */}
                      {!isRecordingPaused ? (
                        <div className="flex items-center gap-0.5 px-4 h-6 overflow-hidden max-w-[120px] md:max-w-none">
                          <div className="w-0.5 bg-pink-500 rounded-full h-1 animate-[pulse_0.8s_infinite]" />
                          <div className="w-0.5 bg-pink-500 rounded-full h-3 animate-[pulse_0.6s_infinite_0.1s]" />
                          <div className="w-0.5 bg-pink-500 rounded-full h-2 animate-[pulse_0.7s_infinite_0.2s]" />
                          <div className="w-0.5 bg-pink-500 rounded-full h-4 animate-[pulse_0.5s_infinite_0.15s]" />
                          <div className="w-0.5 bg-pink-500 rounded-full h-2 animate-[pulse_0.9s_infinite_0.05s]" />
                          <div className="w-0.5 bg-pink-500 rounded-full h-3 animate-[pulse_0.7s_infinite_0.25s]" />
                          <div className="w-0.5 bg-pink-500 rounded-full h-1.5 animate-[pulse_0.6s_infinite_0.12s]" />
                          <div className="w-0.5 bg-pink-500 rounded-full h-4 animate-[pulse_0.8s_infinite_0.08s]" />
                          <div className="w-0.5 bg-pink-500 rounded-full h-2 animate-[pulse_0.5s_infinite_0.22s]" />
                        </div>
                      ) : (
                        <span className="text-xs text-zinc-500 font-bold uppercase tracking-widest animate-pulse">RECORDING PAUSED</span>
                      )}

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
              
              {/* Display Header */}
              <div className="text-center space-y-3 py-4">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-zinc-700 to-zinc-800 border border-white/5 flex items-center justify-center mx-auto shadow-xl">
                  {selectedChat.type === 'private' ? (
                    <img src={selectedChat.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${selectedChat.id}`} className="w-full h-full rounded-2xl object-cover" />
                  ) : (
                    <Users className="w-8 h-8 text-zinc-400" />
                  )}
                </div>
                <h4 className="font-black text-lg text-zinc-100">{selectedChat.name}</h4>
                {selectedChat.type !== 'private' && selectedChat.description && (
                  <p className="text-xs text-zinc-400 bg-white/5 p-3 rounded-xl border border-white/5">{selectedChat.description}</p>
                )}
              </div>

              {/* Members listing */}
              {selectedChat.type !== 'private' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                      Members ({selectedChat.members?.length || 0})
                    </span>
                    {isUserAdmin && (
                      <button 
                        onClick={() => { setShowAddMembersModal(true); setShowInfoDrawer(false); }}
                        className="text-xs font-bold text-pink-500 hover:text-pink-400 flex items-center gap-1"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto border border-white/5 bg-white/5 rounded-2xl p-2 no-scrollbar">
                    {/* Map members. We display IDs since loading names is dynamic, or fetch them */}
                    <div className="text-[10px] text-zinc-400 uppercase tracking-widest font-black p-2">Members List</div>
                    {/* For demo clarity, list members */}
                    <div className="text-zinc-500 text-[10px] p-2 leading-relaxed">
                      {selectedChat.members?.includes(user.uid) && (
                        <div className="flex items-center justify-between text-zinc-300 py-1 font-bold">
                          <span>You (Creator/Admin)</span>
                          <span className="text-[8px] bg-pink-500/10 text-pink-500 border border-pink-500/20 px-1 rounded uppercase tracking-wider">ADMIN</span>
                        </div>
                      )}
                      {selectedChat.members?.map((mId: string) => {
                        if (mId === user.uid) return null;
                        const friendObj = friends.find(f => f.id === mId);
                        const isAdmin = selectedChat.admins?.includes(mId);
                        return (
                          <div key={mId} className="flex items-center justify-between text-zinc-400 py-1.5 border-t border-white/5">
                            <span className="truncate">{friendObj?.name || `User ID: ${mId.substring(0,6)}...`}</span>
                            {isAdmin && (
                              <span className="text-[8px] bg-pink-500/10 text-pink-500 border border-pink-500/20 px-1 rounded uppercase tracking-wider shrink-0">ADMIN</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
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
        <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-between p-3 sm:p-6 animate-in fade-in duration-200 select-none">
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
              // WhatsApp Preview Header: File Size Badge, Crop & Rotation Tools, Video Length Trimmer
              <div className="flex items-center gap-2">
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
            ) : (
              // Camera Mode Switcher (PHOTO / VIDEO)
              <div className="flex bg-white/10 p-1 rounded-full border border-white/10 text-xs font-bold">
                <button 
                  type="button"
                  onClick={() => { setCameraMode('photo'); setCapturedMedia(null); }}
                  className={`px-4 py-1 rounded-full transition-all ${cameraMode === 'photo' ? 'bg-pink-600 text-white' : 'text-zinc-400 hover:text-white'}`}
                >
                  PHOTO
                </button>
                <button 
                  type="button"
                  onClick={() => { setCameraMode('video'); setCapturedMedia(null); }}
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
                <div className="w-full h-full flex items-center justify-center overflow-hidden bg-black relative">
                  <video 
                    key={capturedMedia.url}
                    src={capturedMedia.url} 
                    controls 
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
                    className={`max-w-full max-h-full transition-transform duration-300 ${mediaFitMode === 'cover' ? 'w-full h-full object-cover' : 'object-contain'}`}
                    style={{ transform: `rotate(${mediaRotation}deg)` }}
                  />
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
                  <button
                    type="button"
                    onClick={sendCapturedMedia}
                    className="w-10 h-10 rounded-xl bg-pink-600 hover:bg-pink-700 text-white flex items-center justify-center transition-all shadow-lg shadow-pink-600/30 active:scale-95 shrink-0"
                    title="Send"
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

      {/* Fullscreen WhatsApp Media Viewer Modal */}
      {fullscreenMedia && (
        <FullscreenViewer 
          media={fullscreenMedia} 
          onClose={() => setFullscreenMedia(null)} 
          onReply={(msg) => { setReplyToMessage(msg); }}
          onForward={(msg) => { setForwardMessage(msg); }}
          onDelete={(msg) => { setSelectedMessageForAction(msg); setShowDeletePrompt(true); }}
          onShowInChat={(msgId) => { handleScrollToMessage(msgId); setFullscreenMedia(null); }}
          onReaction={(msg, emoji) => { handleToggleReaction(msg, emoji); }}
          onShowAllMedia={() => { setShowInfoDrawer(true); setFullscreenMedia(null); }}
          onEditMedia={(url, caption) => handleEditVideoFromViewer(url, caption)}
        />
      )}

      {/* WhatsApp Style Delete Prompt Modal */}
      {showDeletePrompt && (
        <div 
          onClick={() => { setShowDeletePrompt(false); setSelectedMessages([]); }}
          className="fixed inset-0 z-[160] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150 select-none"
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
          className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-200 select-none"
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

            {/* List of eligible chats */}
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
          onReply={(msg) => { setReplyToMessage(msg); }}
          onForward={(msg) => { setForwardMessage(msg); }}
          onDelete={(msg) => { setSelectedMessageForAction(msg); setShowDeletePrompt(true); }}
          onShowInChat={(msgId) => { handleScrollToMessage(msgId); setFullscreenMedia(null); setSelectedMessageForAction(null); }}
          onReaction={(msg, emoji) => { handleToggleReaction(msg, emoji); }}
          onShowAllMedia={() => { setShowInfoDrawer(true); setFullscreenMedia(null); setSelectedMessageForAction(null); }}
          onEditMedia={(url, caption) => handleEditVideoFromViewer(url, caption)}
        />
      )}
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

  return (
    <div className="fixed inset-0 z-[120] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-between p-4 animate-in fade-in duration-200 select-none">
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

        {/* Top Right Actions: Reply, Forward, Download, Three-Dot Menu */}
        <div className="flex items-center gap-2 relative">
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
                <button
                  onClick={() => {
                    if (onShowInChat && activeMsg.id !== 'temp') onShowInChat(activeMsg.id);
                    setShowMoreMenu(false);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-white/10 text-left transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-pink-400" />
                  <span>Show in Chat</span>
                </button>

                <button
                  onClick={() => {
                    if (onEditMedia) onEditMedia(media.url, media.caption);
                    setShowMoreMenu(false);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-white/10 text-left transition-colors"
                >
                  <Crop className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Edit</span>
                </button>

                <button
                  onClick={() => {
                    if (onShowAllMedia) onShowAllMedia();
                    setShowMoreMenu(false);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-white/10 text-left transition-colors"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-indigo-400" />
                  <span>All Media</span>
                </button>

                <button
                  onClick={() => {
                    if (onDelete && activeMsg.id !== 'temp') onDelete(activeMsg);
                    setShowMoreMenu(false);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-red-400 hover:bg-red-500/10 text-left transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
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