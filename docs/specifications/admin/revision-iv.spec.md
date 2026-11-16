# Revision IV dashboard contract

Preserve the Revision III dashboard RPC, six-month giving aggregation and latest Sunday attendance. Use Recharts 3 with React 18 for vertical attendance and giving; retain existing report breakdown behavior. Charts have aligned X ticks, Y grids, hover/keyboard tooltips, no permanent point values, responsive full-width containers, increased giving height, and reduced-motion animation control.

Monthly Visitors counts member registrations with current status visitor and added_on from the first of the Manila calendar month through today inclusive. It reads the members table directly, without any attendance requirement. Member IDs count once. Empty results yield zero; read failures remain errors. No schema change or hosted migration is needed.

Metric icon containers stretch within consistently sized cards. Recent members retains ten records and two columns at every viewport; desktop status is at row right, mobile active status is hidden, other statuses remain visible. Long names wrap inside each column. All remote production changes are prohibited in Revision IV.
