import type { Theme } from '../theme'

interface Props {
  theme: Theme
  onToggle: () => void
}

export default function ThemeToggle({ theme, onToggle }: Props) {
  return (
    <button
      className="theme-toggle"
      onClick={onToggle}
      aria-label={theme === 'dark' ? 'Zu hellem Modus wechseln' : 'Zu dunklem Modus wechseln'}
      title={theme === 'dark' ? 'Heller Modus' : 'Dunkler Modus'}
    >
      {theme === 'dark' ? '☀︎ Hell' : '☾ Dunkel'}
    </button>
  )
}
