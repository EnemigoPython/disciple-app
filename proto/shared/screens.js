// Screen assembly, shared by every direction.
//
// Same structure, same data, five stylesheets. Where a direction genuinely
// needs different markup it exports a replacement from its own overrides.js;
// so far none do — see spec/PROTOTYPES.md §5, "One markup, many reveals".

import { NOW, HOME } from '../data.js';
import {
  el, AppShell, Greeting, QuoteBlock, SectionHeader,
  BacklogLink, TaskList,
} from './components.js';

export function HomeScreen() {
  const [overdue, today] = HOME.sections;

  const sections = [];

  if (overdue.items.length) {
    sections.push(
      el(
        'section',
        'home__section home__section--overdue',
        SectionHeader({ label: overdue.label, count: overdue.items.length }),
        // NOTE: the pinned swipe-revealed state (§7) is deliberately NOT shown
        // in round 1. Statically, a revealed row is either slid far enough to
        // clip its own title or padded until the title is a sliver — either
        // way the one overdue row reads as broken, which distracts from the
        // thing this round is actually judging. TaskRow still supports
        // { revealActions: true }; it returns in a later round.
        TaskList(overdue.items)
      )
    );
  }

  sections.push(
    el(
      'section',
      'home__section home__section--today',
      SectionHeader({ label: today.label, count: today.items.length + today.untimed.length }),
      TaskList(today.items),
      el('div', 'home__divider'),
      TaskList(today.untimed)
    )
  );

  const screen = el(
    'div',
    'home',
    Greeting({ text: HOME.greeting, dayLabel: NOW.dayLabel }),
    QuoteBlock(HOME.quote),
    ...sections,
    BacklogLink({ count: HOME.backlogCount })
  );

  return AppShell({ screen });
}

export const SCREENS = {
  home: { label: 'Home', round: 1, build: HomeScreen },
};
