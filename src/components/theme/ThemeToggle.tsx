import { useCallback, useRef } from 'react';
import { useIsDarkTheme } from '@hooks/useIsDarkTheme';
import { runThemeTransition } from './theme-transition';

function flipTheme() {
  // Resolve the direction when the update actually runs: a second click made
  // before the first view transition applied its update must flip back.
  const isDark = document.documentElement.classList.contains('dark');
  document.dispatchEvent(
    new CustomEvent('site:theme-change', { detail: isDark ? 'light' : 'dark' }),
  );
}

export default function ThemeToggle() {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const isDarkMode = useIsDarkTheme();

  const toggleTheme = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect();
    const origin = rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    runThemeTransition(flipTheme, origin);
  }, []);

  return (
    <>
      <button
        className="theme-toggle header-icon-button border-0 p-0"
        id="theme-toggle-btn"
        type="button"
        aria-label="toggle theme"
        aria-pressed={isDarkMode}
        onClick={toggleTheme}
        suppressHydrationWarning
        ref={buttonRef}>
        <i
          className="fa-solid fa-sun text-xl theme-icon-light transition-all duration-300"
          suppressHydrationWarning></i>
        <i
          className="fa-solid fa-moon text-xl theme-icon-dark transition-all duration-300"
          suppressHydrationWarning></i>
      </button>
      <style>{`
        .theme-toggle {
          position: relative;
          z-index: 10;
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .theme-toggle i {
          position: absolute;
          text-shadow: none;
          filter: none;
        }

        /* Light mode: show sun, hide moon */
        .theme-icon-light {
          opacity: 1;
          transform: rotate(0deg) scale(1);
        }
        .theme-icon-dark {
          opacity: 0;
          transform: scale(0.9);
        }

        /* Dark mode: hide sun, show moon */
        html.dark .theme-icon-light {
          opacity: 0;
          transform: scale(0.9);
        }
        html.dark .theme-icon-dark {
          opacity: 1;
          transform: rotate(0deg) scale(1);
        }

        /* Disable icon CSS transition during view transition to avoid conflict */
        html.theme-transition .theme-icon-light,
        html.theme-transition .theme-icon-dark {
          transition: none !important;
        }
      `}</style>
    </>
  );
}
