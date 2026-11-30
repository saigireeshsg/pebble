import json
C=json.load(open('ncert_chapters.json')); V=json.load(open('viva_bank.json'))
q=lambda s: "NULL" if s is None else "'"+str(s).replace("'","''")+"'"
arr=lambda xs: "ARRAY["+",".join(q(x) for x in xs)+"]::text[]" if xs else "'{}'::text[]"
out=["""-- VoiceFirst seed: NCERT chapter catalogue + starter viva bank
create table if not exists ncert_chapters (
  id bigint generated always as identity primary key,
  board text not null default 'CBSE', grade int not null check (grade between 1 and 12),
  subject text not null, book text not null, part int, number int, title text not null,
  unit text, key_terms text[] not null default '{}', title_verified boolean not null default true,
  unique (grade, subject, part, title));
create table if not exists viva_bank_chains (
  id text primary key, grade int not null, subject text not null, chapter_title text not null,
  chapter_id bigint references ncert_chapters(id), title text not null, type text not null,
  image_brief text, misconceptions text[] not null default '{}');
create table if not exists viva_bank_questions (
  chain_id text references viva_bank_chains(id) on delete cascade, ord int not null,
  text text not null, bloom_level text not null, time_limit_sec int not null,
  key_points text[] not null default '{}', primary key (chain_id, ord));
alter table ncert_chapters enable row level security;
alter table viva_bank_chains enable row level security;
alter table viva_bank_questions enable row level security;
create policy "read chapters" on ncert_chapters for select to authenticated using (true);
create policy "read viva chains" on viva_bank_chains for select to authenticated using (true);
create policy "read viva questions" on viva_bank_questions for select to authenticated using (true);
"""]
for c in C:
    unit=None; terms=c['key_terms']
    if c['subject']=='English': unit=terms[0] if terms else None; terms=[]
    out.append(f"insert into ncert_chapters (grade,subject,book,part,number,title,unit,key_terms) values ({c['grade']},{q(c['subject'])},{q(c['book'])},{q(c['part'])},{q(c['number'])},{q(c['title'])},{q(unit)},{arr(terms)}) on conflict do nothing;")
for v in V:
    out.append(f"insert into viva_bank_chains (id,grade,subject,chapter_title,chapter_id,title,type,image_brief,misconceptions) values ({q(v['id'])},{v['grade']},{q(v['subject'])},{q(v['chapter'])},(select id from ncert_chapters where grade={v['grade']} and subject={q(v['subject'])} and title={q(v['chapter'])} limit 1),{q(v['title'])},{q(v['type'])},{q(v['image'])},{arr(v['misconceptions'])}) on conflict do nothing;")
    for x in v['questions']:
        out.append(f"insert into viva_bank_questions values ({q(v['id'])},{x['order']},{q(x['text'])},{q(x['bloom'])},{x['time_sec']},{arr(x['key_points'])}) on conflict do nothing;")
open('voicefirst_seed.sql','w').write("\n".join(out)+"\n")
# check every chain maps to a chapter
titles={(c['grade'],c['subject'],c['title']) for c in C}
print([v['id'] for v in V if (v['grade'],v['subject'],v['chapter']) not in titles])
