import re,json,subprocess,glob
pdf=glob.glob('/root/.claude/uploads/*/5b4527d6-Paul.pdf')[0]
t=subprocess.run(['pdftotext',pdf,'-'],capture_output=True,text=True).stdout.replace('\f','')
t=re.sub(r'\s*\n\s*',' ',t).strip()
marks=["Have you ever","Most of us picture","Then you walk into","Take a single tree","Here’s the problem","So how do you reconnect","None of this makes","Which also means","And the part I keep","So maybe that’s","So next time"]
idx=[t.index(m) for m in marks]+[len(t)]
paras=[t[idx[i]:idx[i+1]].strip() for i in range(len(marks))]
json.dump(paras,open('build/paras.json','w'),ensure_ascii=False,indent=1)
for i,p in enumerate(paras):print(i+1,len(p.split()))
