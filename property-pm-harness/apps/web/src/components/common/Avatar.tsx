import { cn } from "../../lib/utils";
import { getInitials } from "../../lib/utils";

interface AvatarProps {
  src?: string | null;
  alt?: string;
  name?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

export function Avatar({ src, alt, name, size = "md", className }: AvatarProps) {
  const sizes = {
    xs: "w-6 h-6 text-xs",
    sm: "w-8 h-8 text-sm",
    md: "w-10 h-10 text-base",
    lg: "w-12 h-12 text-lg",
    xl: "w-16 h-16 text-xl",
  };

  const bgColors = [
    "bg-primary-100 text-primary-700",
    "bg-green-100 text-green-700",
    "bg-yellow-100 text-yellow-700",
    "bg-red-100 text-red-700",
    "bg-purple-100 text-purple-700",
    "bg-pink-100 text-pink-700",
    "bg-indigo-100 text-indigo-700",
    "bg-teal-100 text-teal-700",
  ];

  const getColor = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return bgColors[Math.abs(hash) % bgColors.length];
  };

  if (src) {
    return (
      <img
        src={src}
        alt={alt || name || "Avatar"}
        className={cn("rounded-full object-cover", sizes[size], className)}
      />
    );
  }

  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-medium select-none",
        sizes[size],
        name ? getColor(name) : "bg-surface-200 text-surface-600",
        className
      )}
      aria-label={name}
    >
      {name ? getInitials(name) : "?"}
    </div>
  );
}

export function AvatarGroup({ avatars, max = 5, className }: { avatars: AvatarProps[]; max?: number; className?: string }) {
  const sizes = {
    xs: "w-6 h-6 text-xs",
    sm: "w-8 h-8 text-sm",
    md: "w-10 h-10 text-base",
    lg: "w-12 h-12 text-lg",
    xl: "w-16 h-16 text-xl",
  };
  return (
    <div className={cn("flex -space-x-2", className)} aria-label="Avatar group">
      {avatars.slice(0, max).map((avatar, index) => (
        <Avatar key={index} {...avatar} className={cn("ring-2 ring-white", avatar.className)} />
      ))}
      {avatars.length > max && (
        <div className={cn("flex items-center justify-center ring-2 ring-white bg-surface-100 text-surface-600 font-medium", sizes.md)}>
          +{avatars.length - max}
        </div>
      )}
    </div>
  );
}
