import type { SourceCategory, SourceFormat } from '../types';

export interface SampleFileSpec {
  name: string;
  category: SourceCategory;
  format: SourceFormat;
  content: string;
  defaultPrivate?: boolean;
}

export const SAMPLE_YEAR_FILES: SampleFileSpec[] = [
  {
    name: 'journal-notes-2026.md',
    category: 'journal',
    format: 'md',
    content: `# 2026 Personal & Team Reflection Journal

## 2026-01-14
Started the year energized after setting a single theme: "Build fewer things, finish them properly." Morning 45-minute walks before checking Slack kept my focus crisp all week.

## 2026-02-19
Shipped the customer onboarding redesign two days early. Team morale felt effortless when scope stayed tight.

## 2026-04-08
Took on the internal AI migration lead role on top of existing platform duties. Excited by the visibility, though I noticed I quietly dropped my morning walks.

## 2026-05-22
Exhausted. Four consecutive days of back-to-back architecture reviews from 9am to 4pm, then coding until 10pm to catch up. Ordered takeout again because I had zero bandwidth to cook.

## 2026-06-15
Major production incident on the billing sync pipeline. I had skipped writing automated rollback checks to hit the June deadline. Felt deeply drained and questioned whether saying yes to every cross-team request was helping anyone.

## 2026-07-07
Turning point conversation with Maya (staff mentor). Decided to hand off legacy maintenance to two squad leads, block 9am–12pm daily as No-Meeting Deep Work, and enforce a strict 5pm shutdown rule.

## 2026-09-18
First full month back into steady rhythm. Weekly Friday retros with the junior devs turned out to be the highlight of my week—teaching clarified my own thinking.

## 2026-10-24
Took a 4-day offline mountain cabin trip with friends. Zero laptop, plenty of trail time. Came back with the clearest product roadmap ideas of the year.

## 2026-11-28
Closed Q4 deliverables ahead of holiday freeze. Realized I never tracked my reading or sleep hours systematically, so my health conclusions are partly guesswork—need better logs next year.
`,
  },
  {
    name: 'calendar-2026.ics',
    category: 'calendar',
    format: 'ics',
    content: `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//YearInReviewAnalyst//Sample2026//EN
BEGIN:VEVENT
DTSTART:20260115T090000Z
DTEND:20260115T110000Z
SUMMARY:Q1 Deep Work - Architecture Planning
CATEGORIES:DeepWork
DESCRIPTION:Uninterrupted morning block for Q1 roadmap spec.
END:VEVENT
BEGIN:VEVENT
DTSTART:20260218T140000Z
DTEND:20260218T150000Z
SUMMARY:Onboarding Redesign Demo & Team Celebration
CATEGORIES:Milestone
DESCRIPTION:High energy demo with product and design.
END:VEVENT
BEGIN:VEVENT
DTSTART:20260512T090000Z
DTEND:20260512T163000Z
SUMMARY:Marathon Cross-Team Syncs (6 consecutive meetings)
CATEGORIES:Meetings
DESCRIPTION:Zero breaks between 9am and 4:30pm; skipped lunch.
END:VEVENT
BEGIN:VEVENT
DTSTART:20260615T073000Z
DTEND:20260615T190000Z
SUMMARY:P1 Billing Sync Incident War Room
CATEGORIES:Incident
DESCRIPTION:11.5 hour incident response and manual data backfill.
END:VEVENT
BEGIN:VEVENT
DTSTART:20260707T110000Z
DTEND:20260707T120000Z
SUMMARY:1:1 Reset with Mentor Maya
CATEGORIES:Mentorship
DESCRIPTION:Agreed to delegate legacy queue and protect mornings.
END:VEVENT
BEGIN:VEVENT
DTSTART:20260714T090000Z
DTEND:20260714T120000Z
SUMMARY:Protected Deep Work Block (Recurring)
CATEGORIES:DeepWork
DESCRIPTION:First week of calendar-enforced focus mornings.
END:VEVENT
BEGIN:VEVENT
DTSTART:20260918T150000Z
DTEND:20260918T160000Z
SUMMARY:Junior Dev Pairing & Retro
CATEGORIES:Mentorship
DESCRIPTION:Energizing coaching session on testing patterns.
END:VEVENT
BEGIN:VEVENT
DTSTART:20261024T080000Z
DTEND:20261027T180000Z
SUMMARY:Offline Mountain Cabin Retreat
CATEGORIES:Personal
DESCRIPTION:No Slack, hiking and reading with close friends.
END:VEVENT
BEGIN:VEVENT
DTSTART:20261120T100000Z
DTEND:20261120T113000Z
SUMMARY:Q4 Reliability Review (Zero P1 Incidents)
CATEGORIES:Milestone
DESCRIPTION:Automated guardrails caught 3 regressions pre-deploy.
END:VEVENT
END:VCALENDAR
`,
  },
  {
    name: 'expenses-2026.csv',
    category: 'expense',
    format: 'csv',
    content: `Date,Category,Merchant,AmountINR,MoodNote
2026-01-10,Fitness,Equilibrium Climbing Gym,2400.00,Energized and grounded
2026-02-14,Dining,Neighborhood Biryani House,950.00,Happy celebration dinner
2026-03-09,Learning,Systems Design Book Bundle,1850.00,Curious and motivated
2026-05-14,Delivery,LateNight Burger Delivery,680.00,Exhausted after 10pm coding
2026-05-21,Delivery,LateNight Rolls Express,740.00,Stress eating during sync overload
2026-05-28,Delivery,Midnight Pizza Co,820.00,Burned out and skipped cooking
2026-06-09,Delivery,LateNight Burger Delivery,650.00,Too tired to grocery shop
2026-06-16,Coffee,Third Wave Espresso Shots,460.00,Post-incident exhaustion
2026-07-12,Fitness,Equilibrium Climbing Gym,2400.00,Back to regular sessions
2026-09-22,Community,Team Chai & Snacks,1200.00,Grateful after mentoring retro
2026-10-24,Travel,Coorg Mountain Cabin Split,8500.00,Deeply restorative weekend
2026-11-15,Hobbies,Pottery & Ceramics Workshop,1900.00,Joyful offline creative time
`,
  },
  {
    name: 'project-retro-2026.txt',
    category: 'project',
    format: 'txt',
    content: `2026-01-30 | Q1 Project Log: Launched Onboarding v2.0 with 18% faster activation. Kept scope to 3 core user flows.
2026-04-12 | Q2 Project Log: Accepted parallel ownership of AI Migration + Billing Sync v3 without reducing existing sprint load.
2026-06-18 | Q2 Post-Mortem: Billing Sync P1 outage lasted 6 hours. Root cause: skipped automated contract tests to hit an arbitrary internal demo date.
2026-07-15 | Q3 Reset Log: Handed off legacy ticket triage to rotating squad owners; instituted mandatory canary checks and protected morning deep work.
2026-10-05 | Q4 Project Log: AI Migration shipped with 99.98% uptime and zero P1 incidents. Mentoring two junior engineers cut PR review bottlenecks by 40%.
2026-12-02 | Year-End Team Retro: Biggest blind spot was confusing "saying yes quickly" with "high impact." August has almost no engineering metrics logged due to summer freeze.
`,
  },
];
