# Pebble

Voice-first assessments for CBSE Grades 6–8. A teacher creates a short spoken assessment and shares one link in the parents' WhatsApp group. Students answer by speaking on a parent's phone. AI transcribes every answer word for word (English, Hindi, Telugu mixed is fine) and scores it against the question's rubric. The teacher sees who needs help and what to re-teach.

## The loop

1. **Create**: pick the chapter. Pebble drafts 3–5 questions aimed at the chapter's weak concepts, each with Bloom's level, key points, misconceptions to listen for and a scoring guide. Preview exactly what students see.
2. **Share**: one link for the parents' WhatsApp group. Students sign in with the parent's mobile number and a 4-digit PIN.
3. **Answer**: questions appear one at a time, with think time, then record, listen, re-record or submit. Submission is automatic at the due time.
4. **Score**: each answer is transcribed and scored 1–4 on seven aspects (accuracy, reasoning, on the question, structure, clarity, flow, confidence), with key points covered or missed and misconceptions found.
5. **Act**: the results page shows each question as students saw it, a "Who needs you" chart (accuracy × fluency), common errors you can tap to see who made them, and each student's recording, transcript and scores.
6. **Grow**: class goal from baseline to midline to endline, chapter health, and saved student practice that counts toward each student's goal.

## Stack

- Next.js 16 (App Router), React 19, Tailwind v4
- Supabase: Postgres with row-level security, auth, storage (private `answers` bucket, public `question-media`)
- Gemini (`gemini-3.8-flash`) for drafting, transcription and scoring. The API key is read server-side from Supabase Vault.

## Run locally

```bash
cp .env.example .env.local   # fill in the values
npm install
npm run dev
```

## Environment variables

| Name | What |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_KEY` | Supabase publishable key |
| `PROCESSING_SECRET` | Shared secret that lets the server call the scoring functions in the database |
| `GEMINI_API_KEY` | Optional. If empty, the key is read from Supabase Vault |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-3.8-flash` |

The NCERT chapter list and the question bank used for practice are in `seed/`.
