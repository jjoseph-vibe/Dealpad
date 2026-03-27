// src/data/templates.ts
// Meeting templates for DealPad - Phase 8

export interface Template {
  id: string;
  name: string;
  emoji: string;
  titleTemplate: string; // e.g. "Discovery Call — {Company}"
  content: any; // TipTap JSON
}

function today(): string {
  return new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function heading(level: number, text: string) {
  return {
    type: 'heading',
    attrs: { level },
    content: [{ type: 'text', text }],
  };
}

function paragraph(text: string, marks?: any[]) {
  if (!text) return { type: 'paragraph' };
  const textNode: any = { type: 'text', text };
  if (marks) textNode.marks = marks;
  return {
    type: 'paragraph',
    content: [textNode],
  };
}

function boldParagraph(label: string, value: string) {
  const content: any[] = [
    { type: 'text', text: label, marks: [{ type: 'bold' }] },
  ];
  if (value) {
    content.push({ type: 'text', text: value });
  }
  return {
    type: 'paragraph',
    content,
  };
}

function bulletList(items: string[]) {
  return {
    type: 'bulletList',
    content: items.map((item) => ({
      type: 'listItem',
      content: [paragraph(item)],
    })),
  };
}

function taskList(items: string[]) {
  return {
    type: 'taskList',
    content: items.map((item) => ({
      type: 'taskItem',
      attrs: { checked: false },
      content: [paragraph(item)],
    })),
  };
}

function hr() {
  return { type: 'horizontalRule' };
}

export function getTemplates(): Template[] {
  const date = today();

  return [
    {
      id: 'blank',
      name: 'Blank Page',
      emoji: '📄',
      titleTemplate: 'Untitled',
      content: {
        type: 'doc',
        content: [{ type: 'paragraph' }],
      },
    },
    {
      id: 'discovery',
      name: 'Discovery Call',
      emoji: '🔍',
      titleTemplate: 'Discovery Call — {Company}',
      content: {
        type: 'doc',
        content: [
          heading(1, 'Discovery Call — {Company}'),
          boldParagraph('Date: ', date),
          boldParagraph('Attendees: ', ''),
          hr(),
          heading(2, 'Situation'),
          bulletList([
            'Current process:',
            'Tools in use:',
            'Team size:',
          ]),
          heading(2, 'Problem'),
          bulletList([
            'Core pain points:',
            'Impact of the problem:',
            'How long has this been an issue:',
          ]),
          heading(2, 'Implication'),
          bulletList([
            'What happens if they don\'t solve this:',
            'Cost of inaction:',
          ]),
          heading(2, 'Need-Payoff'),
          bulletList([
            'What does success look like:',
            'Timeline to decision:',
            'Decision makers:',
          ]),
          hr(),
          heading(2, 'Next Steps'),
          taskList(['Action item 1', 'Action item 2']),
        ],
      },
    },
    {
      id: 'trial-review',
      name: 'Trial Review',
      emoji: '📊',
      titleTemplate: 'Trial Review — {Company}',
      content: {
        type: 'doc',
        content: [
          heading(1, 'Trial Review — {Company}'),
          boldParagraph('Date: ', date),
          boldParagraph('Trial Period: ', ''),
          boldParagraph('Attendees: ', ''),
          hr(),
          heading(2, 'Usage Summary'),
          bulletList([
            'Features used:',
            'Frequency:',
            'Users active:',
          ]),
          heading(2, 'What Worked'),
          bulletList(['...']),
          heading(2, 'What Didn\'t / Gaps'),
          bulletList(['...']),
          heading(2, 'Value Realized'),
          bulletList([
            'Time saved:',
            'Deals/insights found:',
            'Compared to previous process:',
          ]),
          heading(2, 'Pricing Discussion'),
          bulletList([
            'Package discussed:',
            'Budget alignment:',
            'Objections:',
          ]),
          hr(),
          heading(2, 'Decision & Next Steps'),
          bulletList([
            'Decision timeline:',
            'Decision maker buy-in:',
          ]),
          taskList(['Action item 1', 'Action item 2']),
        ],
      },
    },
    {
      id: 'trial-checkin',
      name: 'Trial Check-in',
      emoji: '✅',
      titleTemplate: 'Trial Check-in — {Company}',
      content: {
        type: 'doc',
        content: [
          heading(1, 'Trial Check-in — {Company}'),
          boldParagraph('Date: ', date),
          boldParagraph('Week: ', '(1 / 2 / 3 / 4)'),
          hr(),
          heading(2, 'Usage Since Last Check-in'),
          bulletList([
            'Features explored:',
            'Questions or blockers:',
          ]),
          heading(2, 'Feedback'),
          bulletList(['...']),
          hr(),
          heading(2, 'Next Steps'),
          taskList(['Action item 1']),
        ],
      },
    },
    {
      id: 'renewal',
      name: 'Renewal / Expansion',
      emoji: '🔄',
      titleTemplate: 'Renewal — {Company}',
      content: {
        type: 'doc',
        content: [
          heading(1, 'Renewal — {Company}'),
          boldParagraph('Date: ', date),
          boldParagraph('Current Contract: ', ''),
          boldParagraph('Renewal Date: ', ''),
          hr(),
          heading(2, 'Account Health'),
          bulletList([
            'Usage level:',
            'Key users:',
            'Support history:',
          ]),
          heading(2, 'Value Delivered'),
          bulletList([
            'ROI metrics:',
            'Key wins during contract:',
          ]),
          heading(2, 'Expansion Opportunity'),
          bulletList([
            'Additional seats/users:',
            'New workflows:',
            'Upsell product areas:',
          ]),
          heading(2, 'Pricing'),
          bulletList([
            'Current pricing:',
            'Proposed pricing:',
            'Negotiation notes:',
          ]),
          heading(2, 'Risks'),
          bulletList([
            'Churn signals:',
            'Competitor threats:',
            'Internal champion status:',
          ]),
          hr(),
          heading(2, 'Next Steps'),
          taskList(['Action item 1']),
        ],
      },
    },
    {
      id: 'demo-debrief',
      name: 'Demo Debrief',
      emoji: '🎯',
      titleTemplate: 'Demo Debrief — {Company}',
      content: {
        type: 'doc',
        content: [
          heading(1, 'Demo Debrief — {Company}'),
          boldParagraph('Date: ', date),
          boldParagraph('Attendees: ', ''),
          hr(),
          heading(2, 'What We Showed'),
          bulletList(['...']),
          heading(2, 'Reactions / Engagement'),
          bulletList(['...']),
          heading(2, 'Questions Asked'),
          bulletList(['...']),
          heading(2, 'Objections / Concerns'),
          bulletList(['...']),
          hr(),
          heading(2, 'Next Steps'),
          taskList(['Action item 1']),
        ],
      },
    },
    {
      id: 'meeting-notes',
      name: 'General Meeting Notes',
      emoji: '📝',
      titleTemplate: 'Meeting Notes — {Topic}',
      content: {
        type: 'doc',
        content: [
          heading(1, 'Meeting Notes — {Topic}'),
          boldParagraph('Date: ', date),
          boldParagraph('Attendees: ', ''),
          hr(),
          heading(2, 'Agenda'),
          bulletList(['...']),
          heading(2, 'Discussion'),
          bulletList(['...']),
          heading(2, 'Key Takeaways'),
          bulletList(['...']),
          hr(),
          heading(2, 'Action Items'),
          taskList(['Action item 1']),
        ],
      },
    },
  ];
}
