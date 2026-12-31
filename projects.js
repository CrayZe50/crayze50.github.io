// PROJECTS: released games, one entry per game. A field left '' is simply not shown.
// credits: [name, what they did], one per person.
const projects = [
  {name:'Baristas After Dark', released:'Released in 2026', stats:'470K+ visits, 14.8K favorites',
   about:'A cozy barista simulator with a jazzy twist. Create unique drinks, serve customers, and keep the place running whilst a live jazz band plays.',
   role:'Lead / Scripting / Building / Game Design',
   credits:[['SenseiJayJay','Building'],['Koxy','Animation']],
   image:'shots/baristas.webp', clip:'', link:'https://www.roblox.com/games/131710700277351'},
  {name:"Crazy's Kaizo Regions", released:'Released in 2019', stats:'84K visits, 1.5K favorites',
   about:"An obby game with a twist! Navigate through regions, each filled with rooms that start out friendly and gradually grow so difficult that you'll regret playing them. Features unique mechanics such as jump pads, jump orbs, flip platforms, and much more.",
   role:'Lead / Scripting / Building / Game Design',
   credits:[['ciel_azulsky','Building'],['SenseiJayJay','Building'],['Professor_Skittles','Building'],['Zentiquent','Building'],['SnatcherSamtr','Scripting'],['Knighterisk','Scripting / Building']],
   image:'shots/kaizo.webp', clip:'', link:'https://www.roblox.com/games/3103266746'}
];

// SCRIPT SHOWCASE: things that aren't finished products.
// image: a still picture. clip: a YouTube link, or an .mp4 or .webm file, that plays when the picture is pressed.
const components = [
  {name:'Poly Defenders', about:'A tower defense where players must defend against waves of Floobys using polygonal constructs.', image:'shots/polydefenders.webp', clip:'https://youtu.be/TXb6RJa5WIQ'},
  {name:'BOMBS AWAY', about:'An arcade bomber roguelite where players must clear boards, blow up crates and enemies, collect upgrades, and survive to reach the next round.', image:'shots/bombsaway.webp', clip:'https://youtu.be/nW4qJqo7nu8'},
  {name:'Draw a Masterpiece', about:'A painting tycoon where players trace and color each canvas by hand, earn a score for accuracy, and turn their masterpieces into a growing art empire.', image:'', clip:''}
];

// BUILD SHOWCASE: screenshots of past builds, shown square; pressing one opens the whole picture.
// note is optional, such as the game it's from or who it was made with.
// focus: which part of a wide picture the square shows, 0% is the left edge and 100% the right.
const builds = [
  {name:'Lakeside Village', note:'', image:'shots/village.webp', focus:'40%'},
  {name:'Cafe', note:'Baristas After Dark', image:'shots/cafe.webp', focus:'68%'},
  {name:'Traffic Jam', note:'Poly Defenders map', image:'shots/trafficjam.webp', focus:'56%'},
  {name:'Pleasant Fields', note:'Poly Defenders map', image:'shots/pleasantfields.webp', focus:'10%'}
];
