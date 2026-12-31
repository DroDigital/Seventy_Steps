import plan
p='draft/hill.md'
plan.plan(p,['path','terrace','sheer','hollow','circle','barrow','scarp','ledge','lookout','cleft','altar','standing','climb'],1.5,3,{})
plan.plan(p,['stones','ascent','crown','sheer','summit'],1.5,3,{})
plan.section(p,['path','terrace','sheer','hollow','circle','altar','summit','climb'],'z',1.5,3)
plan.section(p,['ledge','barrow','circle','standing','stones','summit'],'x',1.5,3)
