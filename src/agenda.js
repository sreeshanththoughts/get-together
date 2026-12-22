export const agenda=[
 ['11:00','Welcome, swimming & free play','Meet the families. Set up cricket and badminton. Assign adults to supervise the pool.'],
 ['12:45','Lunch','Keep vegetarian and non-vegetarian serving areas clearly marked.'],
 ['13:30','Family introductions','One quick introduction per family. Invite kids to sign up for a song or dance.'],
 ['13:45','Make four teams','20 min · Mix generations, elect one captain per team and invent a name, cheer and signature gesture. Show the move together.'],
 ['14:05','1 · Bring it!','5–6 calls. Start with a keychain, then make each clue harder. Pass the item to your captain. Only captains approach the host.'],
 ['14:25','2 · Blind portrait','Four turns with fresh pairs. Two married couples in succession, then kids, then open volunteers. The artist draws their own face on an upright sheet while their partner gives verbal directions.'],
 ['15:00','Rest & refreshments','Reset the activity area and lay out four equal sets of empty cups.'],
 ['16:00','Family photo & kids’ caricatures','Start with the group photo. Invite kids for live caricatures and short performances. Confirm the artist with Srinivas.'],
 ['16:25','3 · Cup statue','Two turns. A new pair per team each time. Stand or bend, no sitting. Count empty cups still balanced at the buzzer.'],
 ['16:40','Follow the leader & video','Two volunteers lead a simple step. Everyone copies, then switch leaders. Try Teen Maar or a couples dance. Record short clips only with permission, including parent permission for children.'],
 ['17:00','Tea & snacks','Set out Tambola tickets, pens and prizes.'],
 ['17:15','Tambola','Confirm winning patterns and prizes before calling numbers.'],
 ['18:00','Family quiz & gifts','Confirm Anil or Anand as host. Prepare questions, a tie-breaker and a gift for each planned winner.'],
 ['18:25','Treasure hunt & family time','Give teams clues. Leave time for conversation, laughter and photos.'],
 ['19:45','Scores & prizes','Announce the winning team and hand out game and quiz gifts.'],
 ['20:00','Dinner','Return borrowed items and confirm arrangements for overnight guests.'],
 ['08:30','Breakfast & goodbyes','26 December · Check belongings and return rentals before leaving.']
].map(([time,title,detail],id)=>({id,time,title,detail,day:id===16?26:25,host:''}))

export const gameKit=[
 ['Quiz gifts','1 per winner + 1 spare','Confirm prize count with the quiz host before buying.'],
 ['Portrait boards and A4 paper','4 boards and 20 sheets','Keep sheets vertical, facing outward, a safe distance from the face.'],
 ['Bring it! challenge props','1 backup set','Keychain, ₹1 coin, spare sweater, T-shirt, puzzle cube. Borrow first.'],
 ['Phone and tripod for video','1 set','Ask permission before recording.']
].map(([name,qty,note])=>({name,qty,note,group:name==='Quiz gifts'?'Awards':'Games',status:0,cost:'',owner:'',old:0}))
