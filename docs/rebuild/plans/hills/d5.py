import plan
p='draft/akeley.md'
plan.plan(p,['porch','barnyard','barn','woodshed','kitchen','dining','hall','study','parlour','buttery','lift'],1.5,3,{})
plan.plan(p,['cellar','root_cellar','tunnel','cave','climb','hangar','shaft','span','vault','guest'],1.5,3,{})
plan.plan(p,['lift','cylinders','gallery','outpost','shaft'],1.5,3,{})
plan.section(p,['lift','cylinders','gallery','outpost','shaft','hangar','cave','barnyard','porch','barn'],'z',2,4)
