import AppShell from './AppShell'
import { NAV_ITEMS } from '../utils/roles'

// The Driver area: its own layout with its own menu.
export default function DriverLayout() {
  return <AppShell navItems={NAV_ITEMS.driver} />
}
