import AppShell from './AppShell'
import { NAV_ITEMS } from '../utils/roles'

// The Student area: its own layout with its own menu. On a phone the menu is a tab bar at the bottom, where a thumb reaches.
export default function StudentLayout() {
  return <AppShell navItems={NAV_ITEMS.student} bottomTabs />
}
