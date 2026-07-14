# UI/UX Design

## Visual Direction

- Soft light theme with warm neutrals, teal/amber/coral accents.
- Gradient page background with layered translucent panels.
- Rounded cards and moderate depth shadows.
- Motion used for page entry, panel reveal, toast transitions, and current-time pulse.
- Respect `prefers-reduced-motion`.

## Design Tokens

- semantic color tokens for background, panel, border, text, muted, accent, success, warning, danger
- radius scale: `8, 12, 18, 24`
- spacing scale: `4, 8, 12, 16, 24, 32`
- elevation scale: subtle, medium, focus
- time-grid constants centralized in shared config

## Information Architecture

- `/`: weekly calendar dashboard
- `/day/:date`: daily workspace
- `/week/:weekKey`: weekly review
- `/month/:monthKey`: monthly review
- `/year/:year`: yearly review
- `/settings`: timezone, display, export, backup

## Weekly View Layout

1. top app bar with greeting, quick actions, settings
2. week navigator with range label and previous/next/today controls
3. compact week goals summary strip
4. seven-column calendar board
5. todo/all-day region at the top of each day column
6. vertical time grid from 00:00 to 24:00
7. floating quick add controls and event editor dialog

## State Styling

- today: warm glow + stronger date chip
- selected day: outlined emphasis
- hovered day: subtle tint
- weekend: softened complementary panel tint
- completed todo/goal: muted text + check indicator
- conflict error: inline banner + field-level message + referenced conflicting event summary

## Interaction Design

- click day header => day detail page
- click empty slot / double-click blank grid => create event draft
- click event => view/edit dialog or drawer
- drag event => move date/time
- resize event top/bottom => adjust start/end
- drag/resize snaps to 15 minutes
- todo quick add at day top
- delete actions require confirmation dialog

## Daily View

- hero header with date, completion meter, navigation to previous/next day
- sections: events, todos, daily goals, reflection, stats
- reflection editor autosaves after debounce and also supports explicit save feedback

## Review Pages

- consistent template for week/month/year scopes
- scope header, stats cards, goals list, reflection panel
- side summary on wide screens, stacked on narrow screens

## Accessibility

- keyboard access for navigation and dialogs
- visible focus ring
- sufficient contrast on colored cards
- aria labels for drag handles and controls where possible
- reduced-motion fallback

## Responsive Behavior

- weekly grid horizontally scrolls on narrow screens
- sticky time labels remain visible
- dialogs collapse to full-height drawer on small screens
