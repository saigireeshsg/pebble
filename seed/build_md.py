import json
C=json.load(open('ncert_chapters.json')); V=json.load(open('viva_bank.json'))
L=["# Viva bank","","28 starter viva chains for Grades 6–8 (14 Science, 6 Maths, 5 Social Science, 3 English), 9 of them built on a diagram. Every student gets the same questions in the same order; each question is revealed only after the previous answer is submitted, and no question depends on what the student said.","","The AI assistant uses these as few-shot examples, and teachers can start an assessment from any chain. Diagram chains need the teacher to attach the image described. Seed data: `voicefirst_seed.sql` (tables `viva_bank_chains`, `viva_bank_questions`).",""]
order=["Science","Maths","Social Science","English"]
for s in order:
    L.append(f"## {s}"); L.append("")
    for v in [x for x in V if x['subject']==s]:
        L.append(f"### {v['title']}")
        meta=f"Grade {v['grade']} · {v['chapter']} · {v['type']}"
        L.append(meta+("  \n**Diagram:** "+v['image'] if v['image'] else "")); L.append("")
        for qn in v['questions']:
            L.append(f"{qn['order']}. {qn['text']} *({qn['bloom']}, {qn['time_sec']} sec)*")
            L.append("    - Listen for: "+"; ".join(qn['key_points']))
        L.append(""); L.append("**Misconceptions to catch:** "+"; ".join(v['misconceptions'])); L.append("")
open('viva_bank.md','w').write("\n".join(L))
M=["# NCERT chapters","","152 chapters across the new NCERT textbooks for Grades 6–8: Curiosity (Science), Ganita Prakash (Maths), Exploring Society: India and Beyond (Social Science) and Poorvi (English). Titles were cross-checked on at least two study sites through web search; ncert.nic.in itself could not be opened from this environment, so check against the official PDFs before launch.","","Key terms are curated by us from each chapter's topic, not copied from NCERT text, and a blank cell means not yet curated. Gaps: Grade 7 Social Science Part 2 (4 of 8 titles), Grade 7 English (10 of 15), Grade 8 English (13 of 15). The Grade 8 Social Science book was reported as withdrawn after a court case, so confirm its status.",""]
for s in order:
    M.append(f"## {s}"); M.append("")
    if s=="English":
        M.append("| Grade | No. | Lesson | Unit |"); M.append("| --- | --- | --- | --- |")
    else:
        M.append("| Grade | Part | No. | Chapter | Key terms |"); M.append("| --- | --- | --- | --- | --- |")
    for c in [x for x in C if x['subject']==s]:
        no=c['number'] if c['number'] is not None else "–"
        if s=="English":
            unit=c['key_terms'][0] if c['key_terms'] else ""
            M.append(f"| {c['grade']} | {no} | {c['title']} | {unit} |")
        else:
            part=c['part'] if c['part'] else ""
            M.append(f"| {c['grade']} | {part} | {no} | {c['title']} | {', '.join(c['key_terms'])} |")
    M.append("")
M+=["## Sources","",
"- [Guru-gyan: Curiosity Class 7, 2026-27](https://books.guru-gyan.in/2026/05/ncert-c7-science-26-27.html), [Class 8](https://books.guru-gyan.in/2026/05/ncert-c8-science-26-27.html), [Class 6](https://books.guru-gyan.in/2026/05/ncert-c6-science-26-27.html)",
"- [NetExplanations: Curiosity Class 7](https://www.netexplanations.com/ncert-curiosity-class-7-science-solutions/); [Invincible Edge: Curiosity Class 8](https://invincibleedge.com/ncert-books/class-8/science-curiosity/); [NcertLearners: Curiosity Class 6](https://ncertlearners.com/science-curiosity-class-6/)",
"- [Guru-gyan: Ganita Prakash Class 6](https://books.guru-gyan.in/2025/11/ncert-math-c6.html), [Class 7](https://books.guru-gyan.in/2025/11/ncert-math-c7.html), [Class 8](https://books.guru-gyan.in/2025/11/ncert-math-c8.html); [Vedantu: Class 7 Maths](https://www.vedantu.com/ncert-solutions/ncert-solutions-class-7-maths); [EduRev: Class 8 Ganita Prakash](https://edurev.in/class-8/notes/maths-new-ncert-ganita-prakash-part-1-2-118419)",
"- [Evidyarthi: Exploring Society Class 6](https://www.evidyarthi.in/social-science-class-6/social-science-class-6-book-exploring-society-india-and-beyond); [Supercop: Class 7](https://supercop.in/ncert-books-2025/class7/Exploring-Society-India-and-Beyond-(VII)); [NCERTTextbooks: Class 8 Part I](https://www.ncerttextbooks.com/ncert-books/class-8/social-science/exploring-society-india-and-beyond-part-i/); [Wikipedia: Suparna Diwakar (Class 8 book dispute)](https://en.wikipedia.org/wiki/Suparna_Diwakar)",
"- [StudyRankers: Poorvi Class 6](https://www.studyrankers.com/2024/12/class6-english-ncert-solutions.html); [Vedantu: Poorvi Class 7](https://www.vedantu.com/ncert-solutions/ncert-solutions-class-7-english); [ncertbooks.org: Class 7](https://ncertbooks.org/ncert-books/class-7-english-ncert-book-pdf/); [Invincible Edge: Poorvi Class 8](https://invincibleedge.com/ncert-class-8-english-poorvi/)"]
open('ncert_chapters.md','w').write("\n".join(M))
print(len("\n".join(L)), len("\n".join(M)))
