import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
      className="ugem-glass-surface inline-flex items-center justify-center gap-2 min-h-[40px] px-3 py-2 rounded-xl text-[#0F2118] dark:text-[#ECF5EF] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
    >
      {isDark ? (
        <>
          <Sun className="h-4 w-4 text-[#FACC15]" />
          {!compact && <span>الوضع النهاري</span>}
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-[#0D4A2E]" />
          {!compact && <span>الوضع الليلي</span>}
        </>
      )}
    </button>
  );
}
