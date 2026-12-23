# Parcel Panic VIP: art prompts for placeholder slots

Slots drawn in code as placeholders until real art lands. Existing art is unchanged.

## P9. Next-yard preview frame (result card, switch-track mode)
- Where: under the result card text after a cleared day 1-7. The game draws the next day's yard small (240 px wide, up to 200 px tall) with plain shapes: belts, white switch dots, truck squares in the lane colours, a dashed siding, a "?" at SCAN, a chute triangle. The day's new piece pulses with a gold ring. That drawing is the placeholder.
- Wanted: a frame or "blueprint card" background (a sheet of yard plans, a subtle grid, a gold pin or stamp where the new piece is) that the vector yard sits on. Panel tones #342b56 and #9a7895, gold #ffcb68 for the highlight, in the style of P6-P8. One image per new-piece kind is optional: switch, siding, scan, spawn.
- Size: 480x400 PNG (shown at 240x200 CSS px), transparent outside the card.
- Targets: `src/vip-games/parcel-panic/_shared/art/next-yard-frame.png`; optional `next-yard-pin-{switch,siding,scan,spawn}.png`, 96x96.
- Must not appear: text or numbers (the game writes the caption "New next: ..."), and no real map layout (the game draws it).
