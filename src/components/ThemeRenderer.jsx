import { themeStyles } from '../data/themeStyles';

export default function ThemeRenderer({ theme, children }) {
  const styles = themeStyles[theme] || themeStyles['ai-professional'];
  return <div className={`min-h-full ${styles.shell}`}>{children(styles)}</div>;
}
