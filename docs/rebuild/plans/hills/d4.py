import plan
p='draft/farm.md'
plan.plan(p,['yard','toolhouse','shed','penrow','stalls','hay_stair','loft','kitchen','boarded','bookroom','backhall','landing'],1.5,3,{})
plan.plan(p,['garret','hayloft','barn','pasture','upstairs'],1.5,3,{})
plan.section(p,['upstairs','boarded','kitchen','goldcellar','backhall','landing','hayloft','penrow','loft'],'x',1.5,3)
