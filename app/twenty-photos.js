// Made by tools/photos.js (node tools/photos.js build): the photos in app/photos/ for the $20 Challenge's Photo
// pictures, each with its size, and where the scenes put each item (measured from the Fun pictures). Don't edit by hand.
(function(root){
  const PHOTOS = {"pizza":{"files":{"scene":[1000,1000],"base":[1000,928],"meatballs":[440,480],"pepperoni":[261,240],"mushroom":[284,242],"pineapple":[263,249],"olive":[241,236],"pepper":[290,146],"sweetcorn":[287,187],"basil":[257,267],"ham":[269,253],"sausage":[284,275],"onion":[271,226],"tomato":[275,270],"chicken":[275,225],"jalapeno":[267,242],"worms":[295,121],"sprinkles":[279,201],"sock":[290,236],"sprouts":[277,284]}},"burger":{"files":{"scene":[1000,1000],"plate":[994,360],"bun-bottom":[325,185],"patty":[330,195],"bun-top":[339,198],"cheese":[348,192],"bacon":[346,202],"egg":[334,194],"onion":[341,169],"tomato":[347,167],"pickles":[333,162],"lettuce":[408,276],"flag":[186,307],"fries":[327,372],"ketchup":[361,223],"pineapple":[364,350],"mushroom":[383,262],"avocado":[379,284],"flipflop":[446,284],"fly":[253,260]}}};
  if(typeof module !== 'undefined' && module.exports) module.exports = PHOTOS;
  else root.TwentyPhotos = PHOTOS;
})(typeof window !== 'undefined' ? window : globalThis);
