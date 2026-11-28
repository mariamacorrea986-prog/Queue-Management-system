import AppShell from './AppShell'
import { NAV_ITEMS } from '../utils/roles'

// The Admin area: its own layout with its own menu.
export default function AdminLayout() {
  return <AppShell navItems={NAV_ITEMS.admin} />
}
