// What to photograph for the $20 Challenge's Photo pictures, challenge by challenge. tools/photos.js reads this to
// write the prompts (photos-src/PROMPTS.md) and to name the cut-outs it makes from the photos.
//   look:    how every photo in the challenge is taken (angle, light), so the parts match
//   scene:   the background photo, edge to edge (no cut-out)
//   singles: big parts, one photo each, cut out (base = the thing being built)
//   parts:   small parts that aren't items (burger buns, the ice cream cone), photographed on the sheets
//   items:   each item: what to photograph, or 0 to keep it drawn (snow, glow, stripes, crumbs: effects, not objects).
//            Where the picture shows several of an item (bats, baubles), photograph one: the app repeats it.
// Change a prompt and run `node tools/photos.js prompts` again; ids must match the items in twenty-art.js.
const DAY = 'soft daylight from the top left';
module.exports = {
  pizza: {
    look: 'seen from directly above, ' + DAY,
    scene: 'A rustic wooden kitchen table seen from directly above, warm light, nothing on it',
    singles: {
      base: 'A round pizza base spread with tomato sauce, no cheese and no toppings, golden crust, the whole pizza in the picture',
      'base-cheese': 'A round cheese pizza with melted bubbling mozzarella and no other toppings, golden crust, the whole pizza in the picture',
    },
    items: {
      cheese: 0, pepperoni: 'one round slice of pepperoni', mushroom: 'one thin slice of white mushroom', pineapple: 'one chunk of pineapple',
      olive: 'one sliced black olive ring', pepper: 'one strip of green pepper', sweetcorn: 'a small cluster of five sweetcorn kernels',
      basil: 'one fresh basil leaf', ham: 'one small square of ham', sausage: 'one round slice of sausage', onion: 'one ring of red onion',
      tomato: 'one cherry tomato cut in half, cut side up', chicken: 'one piece of cooked chicken', jalapeno: 'one slice of green jalapeño',
      worms: 'one colourful gummy worm sweet', sprinkles: 'a small pinch of rainbow sprinkles', sock: 'one old white sock with blue and red stripes at the top',
      burnt: 0, sprouts: 'one Brussels sprout',
    },
  },
  burger: {
    look: 'seen from the side at eye level, ' + DAY,
    scene: 'A wooden table in front of a softly blurred warm cafe wall, seen at eye level, the table top across the bottom quarter, nothing on it',
    singles: { plate: 'An empty round white plate seen from the side at eye level, slightly from above' },
    parts: { 'bun-bottom': 'the bottom half of a sesame burger bun, cut side up', patty: 'one grilled beef burger patty', 'bun-top': 'the top half of a sesame seed burger bun' },
    items: {
      cheese: 'one slice of melted cheddar cheese, drooping at the edges', patty2: 0 /* uses the patty photo */, bacon: 'two rashers of crispy bacon, side by side',
      egg: 'one fried egg', onion: 'a few onion rings, flat', tomato: 'two slices of tomato, flat, side by side', pickles: 'a few pickle slices, flat, in a row',
      lettuce: 'a frilly leaf of fresh lettuce, flat', flag: 'a small red flag on a wooden cocktail stick, standing up', fries: 'a red carton full of chips (French fries)',
      ketchup: 'a wide flat splodge of ketchup, seen from the side', pineapple: 'one ring of pineapple, flat', mushroom: 'a few sliced fried mushrooms, flat, in a row',
      avocado: 'a few slices of avocado, flat, in a row', flipflop: 'one old blue flip-flop, flat', burnt: 0, fly: 'one housefly, wings spread',
    },
  },
  icecream: {
    look: 'seen from the front, slightly from above, ' + DAY,
    scene: 'A sunny park with soft blurred green trees and blue sky, seen at eye level, nothing in the middle',
    parts: { cone: 'one empty waffle ice cream cone, point down', vanilla: 'one round scoop of vanilla ice cream' },
    items: {
      choc: 'one round scoop of chocolate ice cream', strawberry: 'one round scoop of strawberry ice cream', mint: 'one round scoop of mint choc chip ice cream',
      sauce: 0, sprinkles: 0, cherry: 'one glossy red cherry with its stalk', wafer: 'one rectangular ice cream wafer', flake: 'one chocolate flake bar',
      bears: 'one gummy bear sweet', umbrella: 'one small blue paper cocktail umbrella, open', bubblegum: 'one round scoop of pink bubblegum ice cream',
      cookie: 'one chocolate chip cookie', buttons: 'one milk chocolate button', marshmallows: 'one pink marshmallow', broccoli: 'one floret of broccoli',
      melt: 0, peas: 0,
    },
  },
  monster: {
    look: 'a soft furry handmade plush toy, front view, soft studio light from the top left',
    scene: 'A softly lit plain studio backdrop, deep blue grey, fading darker at the edges, with a floor',
    singles: { base: 'A round fluffy plush monster toy with pale grey fur, two big round eyes, a wide happy smile and short stubby arms and feet, standing, front view, the whole toy in the picture' },
    items: {
      horns: 'a pair of cream-coloured curved plush horns', wings: 'a pair of purple felt bat wings, spread', eye3: 'one big round plush toy eye',
      tentacles: 'a pair of curly plush tentacle arms', tail: 'a curly plush tail with yellow spikes', crown: 'a shiny gold crown with red and blue jewels',
      glasses: 'a pair of black sunglasses, front view', fangs: 'a pair of small white felt fangs', spots: 0, skates: 'a pair of pink roller skates, side view',
      balloon: 'one pink balloon on a string', tutu: 'a pink tutu skirt', tongue: 'a pink felt tongue sticking out', badge: 'a gold star badge on a red ribbon',
      nappy: 'a white nappy', smell: 0, plasters: 'two sticking plasters crossed in an X',
    },
  },
  sleigh: {
    look: 'seen from the side at eye level, soft warm light',
    scene: 'Snowy rooftops of a little village at night under a dark blue starry sky, the rooftops along the bottom of the picture, lots of empty sky',
    singles: { base: 'An empty red wooden Christmas sleigh with gold trim and curled runners, side view, facing right' },
    items: {
      moon: 'a glowing pale yellow crescent moon', snow: 0, boosters: 'a small silver rocket engine, pointing left, with a bright orange flame coming out of it',
      sack: "Santa's brown sack bulging with toys", elf: 'a happy Christmas elf in a green outfit and pointy hat, waist up', santa: 'a smiling Santa Claus, waist up, waving',
      presents: 'a stack of three wrapped Christmas presents with ribbons', rudolph: 'a reindeer with a shiny red nose, whole body, standing, facing right',
      bells: 'a row of golden jingle bells on a red ribbon', lights: 'a string of glowing coloured fairy lights in a gentle curve', aurora: 0, shooting: 0,
      stocking: 'a green Christmas stocking with a white fluffy top', wreath: 'a round Christmas wreath with a red bow', coal: 'a small pile of lumps of black coal',
      tape: 0, binbag: 'a black bin bag full of rubbish, tied at the top',
    },
  },
  xmastree: {
    look: 'seen from the front at eye level, warm indoor light',
    scene: 'A cosy living room corner with a cream wall, a window and a wooden floor, warm light, empty in the middle',
    singles: { base: 'A real green Christmas fir tree in a red pot, no decorations at all, front view, the whole tree in the picture' },
    items: {
      snow: 0, tinsel: 'a long strand of shiny gold tinsel', lights: 'one glowing fairy light bulb', baubles: 'one shiny red Christmas bauble',
      canes: 'one red and white candy cane', gingerbread: 'one iced gingerbread man biscuit', robin: 'a robin redbreast, perched', star: 'a shiny gold star tree topper',
      presents: 'one wrapped Christmas present with a bow', teddy: 'a brown teddy bear, sitting', chains: 'a long colourful paper chain, in a gentle curve',
      cat: 'a ginger cat curled up asleep', bows: 'one small red ribbon bow', globe: 'a snow globe with a little snowy scene inside',
      needles: 0, loo: 'a long strip of toilet paper', broken: 'a broken red Christmas bauble in pieces',
    },
  },
  snowman: {
    look: 'seen from the front at eye level, bright winter daylight',
    scene: 'A snowy garden on a bright winter day, pale blue sky, smooth snow across the bottom third, empty in the middle',
    singles: { base: 'A plain snowman made of two big snowballs and a smaller head, with no face, no hat and no arms, front view, the whole snowman in the picture' },
    items: {
      sledge: 'a red wooden sledge, side view', arms: 'one bare twiggy stick', earmuffs: 'a pair of fluffy purple earmuffs', hat: 'a black top hat with a red band',
      nose: 'one carrot', smile: 'a curved smile made of small lumps of coal', scarf: 'a red and white striped woolly scarf', buttons: 'one round lump of coal',
      broom: 'an old twig broom, standing', dog: 'a fluffy white dog, sitting', pines: 'a small snowy pine tree', mittens: 'one red knitted mitten',
      robin: 'a robin redbreast, perched', snowballs: 'a pile of snowballs', rain: 0, puddle: 'a shallow puddle of melted snow', mud: 0,
    },
  },
  gingerbread: {
    look: 'seen from the front at eye level, ' + DAY,
    scene: 'A pastel pink kitchen wall with a white table top across the bottom quarter, softly lit, empty in the middle',
    singles: { base: 'A plain gingerbread house with no decorations, no icing and no sweets, front view, the whole house in the picture' },
    items: {
      chimney: 'a small gingerbread chimney with a puff of white smoke', icing: 0, icicles: 'one white icing icicle', windows: 'one square window of see-through yellow boiled sugar',
      door: 'a small chocolate bar door', gumdrops: 'one sugar-coated gumdrop', canes: 'one red and white candy cane, standing', path: 'a few colourful round sweets in a line',
      lollipops: 'one swirly lollipop, standing', man: 'one iced gingerbread man biscuit', buttons: 'one milk chocolate button', sprinkles: 0,
      wreath: 'a small wreath piped in green icing with red sweets', snowman: 'a tiny snowman made of two marshmallows', bite: 0, crack: 0, ants: 'one small black ant',
    },
  },
  pumpkin: {
    look: 'seen from the front at eye level, soft moonlight with a warm glow',
    scene: 'A garden at night under a dark purple starry sky, dark grass across the bottom quarter, empty in the middle',
    singles: { base: 'A big round orange pumpkin with no face carved, front view, the whole pumpkin in the picture' },
    items: {
      moon: 'a glowing full moon', web: 'a delicate spider web, no spider', bats: 'one small black bat flying, wings spread', glow: 0,
      eyes: 'one triangle eye shape cut out of a pumpkin, glowing orange from inside', grin: 'a jagged pumpkin grin cut out, glowing orange from inside',
      hat: "a purple witch's hat with a green band", ghost: 'a friendly white sheet ghost with a smiling face', cat: 'a black cat sitting, looking out',
      sweets: 'a small pile of wrapped sweets', stars: 0, owl: 'a little owl perched on a wooden post', minis: 'two small orange pumpkins side by side',
      leaves: 'one orange autumn leaf', rain: 0, raisins: 'one small box of raisins', toothbrush: 'one toothbrush',
    },
  },
  easter: {
    look: 'seen from the front at eye level, bright spring daylight',
    scene: 'A spring garden lawn with soft blurred flowers and a pale blue sky, bright daylight, empty in the middle',
    singles: { base: 'An empty woven wicker basket with a handle, front view, the whole basket in the picture' },
    items: {
      butterfly: 'one orange butterfly, wings open', chocegg: 'a big milk chocolate Easter egg', goldbunny: 'a gold foil wrapped chocolate bunny',
      painted: 'one painted Easter egg with colourful stripes', chick: 'a fluffy yellow chick', minieggs: 'one pastel coloured mini chocolate egg', bow: 'a big pink ribbon bow',
      bunny: 'a fluffy white bunny rabbit, sitting', daffodils: 'a small bunch of yellow daffodils, standing', carrot: 'one orange carrot with green leaves',
      sun: 0, bunting: 'a string of pastel triangle bunting in a gentle curve', lamb: 'a fluffy white lamb, standing', ladybird: 'one red ladybird',
      rotten: 'a cracked green rotten egg', hole: 0, puddle: 'a muddy puddle',
    },
  },
  sandcastle: {
    look: 'seen from the front at eye level, bright sunny daylight',
    scene: 'A sunny sandy beach with calm blue sea and blue sky, the sand across the bottom third, empty in the middle',
    singles: { base: 'A sandcastle with a square tower and walls, made of wet sand, front view, the whole sandcastle in the picture' },
    items: {
      sun: 0, seagull: 'one seagull flying, wings spread', moat: 0, towers: 'one round sandcastle tower made from a bucket', flag: 'a small red paper flag on a stick',
      shells: 'one seashell', bucket: 'a blue plastic bucket and spade', starfish: 'one orange starfish', crab: 'one small red crab', ball: 'a colourful beach ball',
      boat: 'a small sailing boat with a white sail', dolphin: 'a dolphin jumping', umbrella: 'an open red and white beach umbrella, standing',
      icecream: 'an ice cream cone with one scoop', seaweed: 'a clump of green seaweed', wave: 'a big splashing sea wave', crisps: 'one empty crumpled crisp packet',
    },
  },
  castle: {
    look: 'seen from the front at eye level, ' + DAY,
    scene: 'A green meadow under a blue sky with a few soft clouds, the grass across the bottom third, empty in the middle',
    singles: { base: 'A grey stone castle keep with battlements and an arched wooden door, front view, the whole castle in the picture' },
    items: {
      rainbow: 0, dragon: 'a friendly green dragon toy with wings, flying', towers: 'one round stone castle tower with a blue pointed roof', unicorn: 'a white unicorn, standing',
      banners: 'one long red banner with a gold edge, hanging', window: 'one arched stained glass window', moat: 0, drawbridge: 'a lowered wooden drawbridge with chains',
      flags: 'one small yellow flag on a pole', knight: 'a knight in shining armour, standing', clouds: 'one fluffy white cloud', balloon: 'a red and yellow hot air balloon',
      trees: 'one round green leafy tree', guard: 'a castle guard in a red tunic, waist up', washing: 'a washing line with colourful pants pegged on it', mud: 0, bin: 'a green wheelie bin',
    },
  },
  underwater: {
    look: 'seen from the front, underwater, soft blue light from above',
    scene: 'Deep clear blue sea with light rays from above and a sandy sea floor across the bottom quarter, empty in the middle',
    singles: { base: 'A round underwater house like a dome with a round porthole window and a door, front view, the whole house in the picture' },
    items: {
      submarine: 'a small yellow submarine', jellyfish: 'one glowing pink jellyfish', fish: 'one small yellow fish, side view', turtle: 'a sea turtle swimming',
      seaweed: 'one tall strand of green seaweed', bubbles: 0, octopus: 'a friendly purple octopus', mailbox: 'a big seashell on a post like a letterbox',
      coral: 'one branch of red coral', treasure: 'an open treasure chest full of gold coins', whale: 'a friendly grey whale, side view', seahorse: 'one seahorse',
      path: 'a few smooth round pebbles', starfish: 'one orange starfish', boot: 'one old wellington boot', can: 'one rusty tin can', crack: 0,
    },
  },
  movienight: {
    look: 'seen from the front at eye level, soft evening lamp light',
    scene: 'A cosy living room in the evening, dark blue walls, a soft rug on the floor, empty in the middle',
    singles: { 'base-1': 'A wide flat screen TV on a low wooden stand, the screen dark, front view', 'base-2': 'A big blue sofa, front view, nothing on it' },
    items: {
      lights: 'a string of glowing fairy lights in a gentle curve', film: 0, cushions: 'one pink cushion', dog: 'a small dog lying down, relaxed', blanket: 'a folded green checked blanket',
      popcorn: 'a red and white striped box of popcorn', drink: 'a cup of fizzy drink with a straw', nachos: 'a bowl of nachos', sweets: 'a bowl of pick and mix sweets',
      slippers: 'one fluffy pink slipper', lamp: 'a tall floor lamp, switched on', poster: 'a framed film poster of a space rocket', console: 'one games controller',
      cat: 'a grey cat lying down', buffering: 0, spill: 0, crumbs: 0,
    },
  },
  playground: {
    look: 'seen from the front at eye level, bright sunny daylight',
    scene: 'A sunny park with green grass across the bottom third and blue sky, empty in the middle',
    items: {
      balloon: 'a red and yellow hot air balloon', kite: 'a pink diamond kite with a tail', zipwire: 0, climbing: 'a green metal climbing frame', slide: 'a red playground slide, side view',
      swings: 'a blue metal swing set with two swings', seesaw: 'a wooden seesaw, side view', roundabout: 'a red playground roundabout', horse: 'one spring rocking horse for a playground',
      sandpit: 'a wooden sandpit full of sand', clouds: 'one fluffy white cloud', tree: 'one big round green leafy tree', hopscotch: 0, bubbles: 0,
      puddle: 'a muddy puddle', gum: 0, sign: 'an "Out of order" sign on a post',
    },
  },
  treehouse: {
    look: 'seen from the front at eye level, ' + DAY,
    scene: 'A sunny garden with green grass across the bottom quarter and blue sky, empty in the middle',
    singles: { base: 'A big leafy oak tree with a wooden treehouse built in its branches, front view, the whole tree in the picture' },
    items: {
      flag: 'a black pirate flag on a pole', lights: 'a string of glowing fairy lights in a gentle curve', flowers: 'a window box of red flowers', birdbox: 'a wooden bird box',
      telescope: 'a brass telescope', bucket: 'a metal bucket hanging on a rope', tyre: 'a tyre swing hanging on a rope', squirrel: 'a red squirrel',
      ladder: 'a rope ladder, hanging', slide: 'a yellow plastic slide, side view', apples: 'one red apple', owl: 'a little brown owl, perched', tent: 'a small orange tent',
      sign: 'a small wooden sign that says MEMBERS ONLY', hole: 0, plank: 'a broken wooden plank', nettles: 'a clump of stinging nettles',
    },
  },
  robot: {
    look: 'a shiny toy robot, front view, soft studio light from the top left',
    scene: 'A softly lit pale grey studio backdrop with a floor, empty in the middle',
    singles: { base: 'A boxy retro toy robot painted white, with a square head, a box body, arms and legs, front view, standing, the whole robot in the picture' },
    items: {
      jetpack: 'one small silver rocket tank of a jetpack', boots: 'one rocket boot with a small flame', antenna: 'a robot antenna with a red ball on top',
      propeller: 'a propeller beanie hat', eyes: 'a pair of glowing blue robot eyes', speaker: 'a small round speaker grille', heart: 'a small screen showing a pink heart',
      buttons: 'a row of coloured buttons', claws: 'one metal robot claw', dog: 'a small silver toy robot dog', drone: 'a small white drone flying',
      toolbox: 'a red metal toolbox', shoulders: 'one small round orange light', bowtie: 'a red bow tie', rust: 0, oil: 0, spring: 'one metal spring',
    },
  },
  superhero: {
    look: 'seen from the front at eye level, ' + DAY,
    scene: 'A city street with tall buildings softly blurred under a blue sky, empty in the middle',
    singles: { base: 'A child-sized superhero action figure toy in a plain white suit, standing tall with hands on hips, front view, the whole figure in the picture' },
    items: {
      city: 0, cape: 'a red superhero cape, flowing', mask: 'a purple superhero eye mask', logo: 'a gold star badge', belt: 'a yellow utility belt',
      gloves: 'one yellow superhero glove', boots: 'a pair of yellow superhero boots', shield: 'a round purple and gold shield', powers: 0, sidekick: 'a small dog in a little red cape',
      signal: 0, jet: 'a small silver jet plane flying', wings: 'one small white feathered helmet wing', medal: 'a gold medal on a ribbon',
      pants: 'a pair of spotty pants', curlers: 'one pink hair curler', banana: 'one banana skin',
    },
  },
  rocket: {
    look: 'a toy rocket model, side view, bright light from the top left',
    scene: 'Deep space, dark navy with stars, empty in the middle',
    singles: { base: 'A tall slim white space rocket, standing upright, side view, no fins, the whole rocket in the picture' },
    items: {
      planet: 'a planet with rings', moon: 'the full moon', satellite: 'a satellite with solar panels', alien: 'a friendly little green alien toy in a flying saucer',
      flames: 0, boosters: 'one white rocket booster, upright', stripes: 0, fins: 'one red rocket fin', window: 'a round porthole with an astronaut looking out',
      nose: 'a red rocket nose cone', comet: 'a comet with a glowing tail', spacewalk: 'an astronaut floating in a white spacesuit', portholes: 'one round porthole window',
      flag: 'a small orange flag on a pole', smoke: 0, cardboard: 'one flat cardboard wing cut out of a box', junk: 'a floating old tin can',
    },
  },
  bedroom: {
    look: 'seen from the front at eye level, soft indoor light',
    scene: 'A kid\'s bedroom with pale lilac walls and a wooden floor, empty, softly lit',
    singles: { base: 'A single wooden bed with a white duvet and a pillow, side view, nothing on it' },
    items: {
      stars: 0, posters: 'one framed poster of a mountain', lights: 'a string of glowing fairy lights in a gentle curve', shelf: 'a tall bookshelf full of colourful books',
      disco: 'a shiny disco ball', lamp: 'a lava lamp, glowing', rug: 'a round green fluffy rug, seen from slightly above', slide: 'a yellow plastic slide, side view',
      hamster: 'a hamster in a small cage', beanbag: 'an orange beanbag', window: 'a window at night showing stars', guitar: 'an acoustic guitar, standing',
      plant: 'a green plant in a pot', puppy: 'a puppy lying down', homework: 'a messy pile of homework papers and books', alarm: 'a red alarm clock with two bells', socks: 'a pair of old socks',
    },
  },
  racecar: {
    look: 'seen from the side at eye level, ' + DAY,
    scene: 'A race track with a grey road across the bottom quarter, a grandstand behind and blue sky, empty in the middle',
    singles: { base: 'A sleek white race car, side view, facing right, no driver, no numbers, the whole car in the picture' },
    items: {
      flag: 'a black and white chequered flag on a pole', trophy: 'a shiny gold trophy cup', turbo: 0, driver: 'a racing driver in a helmet, head and shoulders',
      glow: 0, spoiler: 'a black racing car spoiler wing, side view', stripes: 0, flames: 0, number: 0, rims: 'one shiny chrome car wheel, side view',
      crowd: 0, headlights: 0, mirrors: 'one car wing mirror', confetti: 0, learner: 'a red L plate', mud: 0, flat: 'one flat car tyre',
    },
  },
  cake: {
    look: 'seen from the front at eye level, ' + DAY,
    scene: 'A pastel pink party room wall with a white table top across the bottom quarter, softly lit, empty in the middle',
    singles: { base: 'A two layer round birthday cake covered in smooth pink icing, no decorations, on a white cake stand, front view' },
    items: {
      balloons: 'one red party balloon on a string', layer: 'one extra round cake layer with purple icing', buttons: 'one milk chocolate button', drips: 0, sprinkles: 0,
      strawberries: 'one strawberry', candles: 'one striped birthday candle, lit', bunting: 'a string of colourful triangle bunting in a gentle curve',
      horn: 'a gold glittery unicorn horn', hat: 'a blue party hat', presents: 'a wrapped present with a bow', writing: 0, cupcake: 'a cupcake with pink icing',
      sparklers: 'one lit sparkler', swipe: 0, sprout: 'one Brussels sprout', dog: 'a cheeky brown dog, sitting, licking its lips',
    },
  },
  pancakes: {
    look: 'seen from the front, slightly from above, ' + DAY,
    scene: 'A breakfast table with a white tablecloth across the bottom quarter and a softly blurred sunny kitchen behind, empty in the middle',
    singles: { base: 'A stack of three fluffy pancakes on a white plate, nothing on top, front view, slightly from above' },
    items: {
      extra: 0, syrup: 0, banana: 'one slice of banana', blueberries: 'one blueberry', strawberries: 'one strawberry cut in half', butter: 'a pat of butter',
      cream: 'a swirl of whipped cream', scoop: 'one scoop of vanilla ice cream', chips: 'one chocolate chip', cherry: 'one glossy red cherry with its stalk',
      juice: 'a glass of orange juice', mug: 'a mug of hot chocolate with steam', lemon: 'a wedge of lemon', sprinkles: 0, burnt: 0, ketchup: 'a bottle of ketchup',
      sardine: 'one sardine',
    },
  },
  pirateship: {
    look: 'seen from the side at eye level, bright sunny daylight',
    scene: 'A calm blue sea under a blue sky with a few clouds, the sea across the bottom third, empty in the middle',
    singles: { base: 'A wooden pirate ship with a mast but no sails and no flag, side view, facing right, the whole ship in the picture' },
    items: {
      captain: 'a friendly pirate captain with a hat and a big smile, waist up', sails: 'a big white square sail, billowing', nest: "a wooden crow's nest on a mast",
      flag: 'a black skull and crossbones pirate flag', treasure: 'an open treasure chest full of gold', cannons: 'one black cannon, side view',
      plank: 'a wooden plank', anchor: 'a black iron anchor', parrot: 'a colourful parrot, perched', octopus: 'a friendly pink octopus', island: 'a small sandy island with one palm tree',
      gulls: 'one seagull flying', lantern: 'an old ship lantern, glowing', mermaid: 'a mermaid doll with a green tail', leak: 0, tatty: 0, duck: 'a yellow rubber duck',
    },
  },
};
