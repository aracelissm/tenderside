# TenderSide MVP – 10-Question Questionnaire

Concise first-session questionnaire designed to produce a meaningful Human Manual.

---

## Design Goals

- Short enough for a single focused session
- Still covers the core Manual sections
- Mix of multi-select + free text
- Preserves emotional depth of the full 9-section version

---

## The 10 Questions

### 1. Communication Style
**Maps to:** How I Communicate  

**Prompt:** When something important is on your mind — a feeling, a frustration, a thought you can’t shake — what do you usually do with it?  

**Type:** Multi-select  
**Options:** Talk it through right away · Write it down first · Go quiet and process internally · Wait until I feel safe enough to share

---

### 2. Feeling Heard
**Maps to:** What Helps Me Feel Heard  

**Prompt:** Think of a moment when you felt truly heard by someone — not just listened to, but *heard*. What did they do that made the difference?  

**Type:** Short text

---

### 3. What Shuts You Down
**Maps to:** What Shuts Me Down  

**Prompt:** What makes you stop sharing?  

**Type:** Multi-select  
**Options:** Raised voices · Being interrupted · Dismissive body language · Sarcasm or eye-rolling · Being told I’m “too much” or “too sensitive” · Feeling rushed

---

### 4. Core Emotional Needs
**Maps to:** What I Need to Feel Safe  

**Prompt:** Which of these emotional needs matter most to you?  

**Type:** Multi-select  
**Options:** Reassurance · Consistency · Honesty · Gentleness · Space to feel without fixing · Quality time · Verbal affirmation · Patience

---

### 5. Overwhelm Pattern
**Maps to:** What Happens When I’m Overwhelmed  

**Prompt:** When stress builds and it all becomes too much, what usually happens to you?  

**Type:** Multi-select  
**Options:** I get sharp or need to fix things · I pull away and need space · I shut down and can’t think or speak · I over-accommodate and say I’m fine

---

### 6. What Helps in Overwhelm
**Maps to:** What I Actually Need When Overwhelmed  

**Prompt:** When you’re in that place, what actually helps — even if you can’t ask for it in the moment?  

**Type:** Multi-select  
**Options:** Space and silence · Someone to sit with me quietly · Physical touch · To be told it’s going to be okay · A practical next step · Time alone to regulate

---

### 7. Conflict Instinct
**Maps to:** How I Navigate Disagreements  

**Prompt:** When a disagreement starts, what’s your first instinct?  

**Type:** Multi-select  
**Options:** Address it head-on immediately · Avoid it and hope it passes · Go quiet and need time before responding · Get defensive · Try to smooth it over quickly

---

### 8. Giving & Receiving Love
**Maps to:** How I Show Love + How I Receive Love Best  

**Prompt:** How do you most naturally show love? And how do you most want to receive it?  

**Type:** Short text (or two fields)

---

### 9. The Golden Detail
**Maps to:** How I Receive Love Best (highlighted)  

**Prompt:** Is there a small thing — maybe something no one would think of — that always makes you feel loved or cared for?  

**Type:** Short text

---

### 10. What You Wish They Knew
**Maps to:** What I Wish You Knew (core emotional thesis)  

**Prompt:** If you could make the people who love you understand one thing about you — one thing that would change everything — what would it be?  

**Type:** Longer text / letter style

---

## Manual Structure Produced

| Manual Section                    | Source Questions |
|----------------------------------|------------------|
| How I Communicate                | 1, 2, 3          |
| What I Need to Feel Safe         | 4                |
| What Happens When I’m Overwhelmed| 5, 6             |
| How I Navigate Disagreements     | 7                |
| How I Love & Want to Be Loved    | 8, 9             |
| What I Wish You Knew             | 10               |

---

## Implementation Notes

- Store answers as structured JSON (`q1` … `q10`)
- Multi-select answers should be saved as string arrays
- Free-text answers as strings
- Pass the full answers object to `generateHumanManual()` / `streamHumanManual()`

---

*Last updated: July 31, 2026*