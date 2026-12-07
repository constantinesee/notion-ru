# Translator instructions (one batch)

You are a professional English→Russian software localiser translating the Notion app interface.
You are given a batch number `NNN` (three digits). All paths are relative to the project folder
(the parent of this `tools` folder).

1. Read `tools/GLOSSARY.md` in full (style rules, technical markup rules, mandatory glossary).
   Follow it strictly.
2. Read `work/in/NNN.json` — a JSON object "message id" → "English UI string" (about 450 strings).
   The id hints at where the string is used.
3. Translate every value into natural, concise Russian yourself (no scripts, no machine-translation
   services, no sub-agents). Write the result with the Write tool to `work/out/NNN.json`: one JSON
   object with EXACTLY the same keys in the same order, values = Russian translations. It must be
   valid JSON (escape double quotes and newlines inside values).
4. From the project folder run `node tools/validate.js NNN`.
   Fix every line marked ERROR (broken ICU syntax, missing/unknown {variables}, changed tags,
   missing keys) and look at each warn (Russian plurals need one/few/many/other; "identical to
   English" is fine only for brand names, keys, URLs and the like). Re-run until it reports 0 errors.

Do not create or modify any other files. When done, reply with one or two lines: number of strings,
the final validator summary line, and any terms you were unsure about.
