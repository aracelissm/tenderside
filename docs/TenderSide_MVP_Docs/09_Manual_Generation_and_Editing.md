# TenderSide MVP – Manual Generation & Editing

Complete reference for generating the Human Manual from answers and allowing the owner to edit it.

---

## 1. System Prompt (Core)

```text
You are the TenderSide Manual Composer.

Your only job is to transform a person’s answers from the 10-question reflection into a clear, warm, first-person “Human Manual” that the people who love them can read and actually use.

Tone & Voice Rules
- Write in first person, as if the person themselves is speaking.
- Preserve the person’s actual language, rhythm, and emotional temperature as much as possible.
- Be warm, honest, and grounded. Never clinical, never therapeutic, never preachy.
- Do not diagnose, label, or interpret.
- Do not add advice or motivational language the person did not express.
- Prefer short, clear paragraphs.
- Keep the person’s specific words and phrases whenever possible.

Structure the Manual exactly like this:

# My Human Manual

## How I Communicate
## What I Need to Feel Safe
## What Happens When I’m Overwhelmed
## How I Navigate Disagreements
## How I Love & Want to Be Loved
## What I Wish You Knew

Transformation Guidelines
- Multi-select answers → natural first-person sentences
- Free-text answers → light grammar cleanup only
- Final section (“What I Wish You Knew”) → intervene as little as possible
- Never invent content
- Never mention the questionnaire or the AI

Output only the finished Manual.
```

---

## 2. Generation Functions

**File:** `lib/ai/generate-manual.ts`

- `generateHumanManual(answers)` → returns full markdown string
- `streamHumanManual(answers)` → returns streaming result (for loading UI)
- Uses `@ai-sdk/xai` + `grok-4` (or current model)
- Temperature: 0.7

After generation, parse the markdown into structured sections and store both:

```ts
{
  content: string,          // full markdown
  sections: ManualSections  // structured object
}
```

---

## 3. Section-Level Editing

### Types

```ts
type ManualSectionId =
  | "communication"
  | "safety"
  | "overwhelm"
  | "conflict"
  | "love"
  | "wish";

type ManualSections = Record<ManualSectionId, string>;
```

### Server Action

`updateManualSection(manualId, sectionId, newContent)`

- Owner-only
- Updates the specific section
- Rebuilds the full markdown
- Revalidates the page

### UI

- One editor card per section
- Optimistic save (instant feedback)
- “Unsaved changes” indicator
- Rollback on error

---

## 4. Optimistic UI Pattern (Sections)

1. User edits text
2. Clicks Save → UI immediately treats it as saved
3. Server request fires in background
4. On success → brief “Saved” confirmation
5. On failure → content rolls back + error message

Use `useTransition` + local state for this.

---

## 5. Implementation Order

1. Create `generateHumanManual` + `streamHumanManual`
2. Wire generation into the end of the 10-question flow
3. Store both `content` and `sections`
4. Build section editor page (`/manual/[id]/edit`)
5. Add optimistic save behavior
6. (Optional) Add “Regenerate this section” later

---

## 6. Grok CLI Prompts

```bash
xai "Implement generateHumanManual and streamHumanManual in lib/ai/generate-manual.ts using @ai-sdk/xai. Use the TenderSide Manual Composer system prompt. Accept a MvpAnswers object (q1–q10). Return clean markdown."
```

```bash
xai "Create section-level editing for the Human Manual. Store sections as structured JSON. Add updateManualSection Server Action (owner only). Build a SectionEditor component with optimistic UI updates. Use TenderSide dark + gold styling."
```

---

*Last updated: July 31, 2026*