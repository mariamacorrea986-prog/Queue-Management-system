import AppShell from './AppShell'
import { NAV_ITEMS } from '../utils/roles'

// The Operator area: its own layout with its own menu.
export default function OperatorLayout() {
  return <AppShell navItems={NAV_ITEMS.operator} />
}
