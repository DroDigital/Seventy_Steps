import plan
p='draft/hound.md'
plan.plan(p,['lychgate','grave','tombs','church','tower','mausoleum','library','vault_steps','catafalque'],1.5,3,{'grave':'bh','tower':'tow','vault_steps':'well','library':'librar','catafalque':'li','@':{1:(-11,35.6,'.OOO.'),2:(-11,38.6,'OOOOO'),3:(-11,41.6,'.OOO.')}})
plan.plan(p,['robbers','grave','dromos','coffin','delving','ossuary','catacomb','museum','charnel','vault_steps','catafalque'],1.5,3,{'grave':'sh','delving':'del','vault_steps':'well','catafalque':'li','dromos':'dr','charnel':'charn'})
plan.section(p,['tombs','church','library','coffin','dromos','robbers','museum','catacomb','charnel'],'z',1.5,3,{'library':'lib','catacomb':'cat','charnel':'char','robbers':'rob','dromos':'drom'})
