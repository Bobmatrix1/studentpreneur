import { cn } from './ui/utils';

interface VerifiedBadgeProps {
  user: {
    role?: string;
    isVerified?: boolean;
    verificationType?: 'paid_blue' | 'partner_green' | 'admin_pink';
  };
  className?: string;
  size?: number;
}

export default function VerifiedBadge({ user, className, size = 16 }: VerifiedBadgeProps) {
  let colorClass = "";
  
  // 1. If explicitly verified, use that specific type color
  if (user.isVerified) {
    if (user.verificationType === 'partner_green') {
      colorClass = "text-green-500";
    } else if (user.verificationType === 'admin_pink') {
      colorClass = "text-pink-500";
    } else {
      // Default to Blue for paid or generic verification
      colorClass = "text-blue-500";
    }
  } 
  // 2. Fallback: If not explicitly verified but is an admin, show pink
  else if (user.role === 'admin') {
    colorClass = "text-pink-500";
  }

  if (!colorClass) return null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={cn(colorClass, "shrink-0", className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* High-density circular starburst path */}
      <path
        fill="currentColor"
        d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.67-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.67-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"
      />
      {/* Centered White Checkmark */}
      <path
        fill="white"
        d="M10.5 14.5l-2.5-2.5 1.4-1.4 1.1 1.1 3.1-3.1 1.4 1.4-4.5 4.5z"
      />
    </svg>
  );
}
