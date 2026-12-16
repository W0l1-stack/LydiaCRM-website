# Claude motion prototype (review copy, not published)

A built copy of the LydiaCRM homepage motion prototype from the approved Bloom & Co. storyboard (signed off 16 Dec 2026), combined with the six-screen hero camera from the V6 review (PR #6).

- Logo reveal: the app's mark builds itself, "Lydia" rises letter by letter with "Business OS", then the lockup settles into the header. Once per visit; static with reduced motion.
- Hero: "From first message to paid invoice." Six real screens as glass slabs that drift and lean towards the pointer. On scroll they fan out and Olivia's conversation swings past the dashboard to the front.
- Journey chapter 1 (Enquiry): pinned chapter index, the real inbox capture moving in on her two questions and the "Draft for approval" badge.
- Phones: a sliding stack of three phone screens, then the chapter stacked.

Open `preview/claude-motion/index.html` from this branch in a browser (it also works straight from the file, no server needed). To replay the logo reveal, open it in a new tab.

The sections below the journey are the current homepage; their recorded video clips are left out of this copy. Inbox captures are cropped above the composer, where the local demo copy says no email provider is connected.

Source: React components on branch `site/motion-prototype` of the private CRM repo (`website/src`: Hero.jsx, HeroCamera.jsx, Journey.jsx, LydiaMark.jsx, Intro.jsx). Leaves the root homepage and the gh-pages publishing branch unchanged.
