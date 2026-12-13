/* The library's plain, editable lists. Titles and card numbers are exact strings.
   A title not in bookTitles is not in the catalog. Keep card numbers in quotes
   so their leading zeroes survive. Books/cards not in a status list are available/valid. */
window.PENNY_LIBRARY_DATA = {
  // Names follow the sprite filenames in assets/config.js.
  patronNames: [
      "Abigail Lovell",
      "Alex Foster",
      "Alice Gilliam",
      "Arthur Sudworth",
      "Audrey Ramirez",
      "Caroline Radcliff",
      "Charlotte Wainwright",
      "Curtis Thatch",
      "Elizabeth Heikens",
      "Emma Powell",
      "Evangeline Warren",
      "Grace Collins",
      "Harry Gable",
      "Liam York",
      "Lian Zhang",
      "Libby Talbot",
      "Oliver Dunn",
      "Quinn Abbott",
      "Rosie Dawkins",
      "Ruby Bartlett",
      "Rufus Abney",
      "Sitara Noakes",
      "Thomas Cavendish",
      "Veronica Teasley",
      "Winnie Hansard"
  ],
  bookTitles: [
    "The House on Briar Lane", "A Pocket Guide to Moths", "Letters from the Orchard",
    "The Smallest Garden", "An Atlas of Quiet Places", "The Sunday Baker",
    "The Beekeeper's Almanac", "A Winter by the Sea", "The Secret Life of Ferns",
    "The Clockmaker's Daughter", "A Bowl of Pears", "The Book of Little Birds",
    "Moonlight over Mill Street", "A History of the Old Bridge", "The Violet Notebook",
    "Tea at Half Past Four", "The Lantern in the Window", "The Last Summer Rose",
    "Field Notes from the Marsh", "The Village Embroiderer", "A Cabinet of Curiosities",
    "The Paper Boat", "Songs for a Rainy Afternoon", "The Station Cat"
  ],
  // Optional title-to-author mapping; an unknown author stays blank on the slip.
  bookAuthors: {},
  checkedOutTitles: [
    "A Winter by the Sea", "The Sunday Baker", "The Paper Boat", "The Violet Notebook"
  ],
  restrictedTitles: [
    "A Cabinet of Curiosities", "A History of the Old Bridge", "The Beekeeper's Almanac"
  ],
  cardNumbers: [
    "001427", "004892", "010638", "012540", "018263", "021459",
    "025701", "030864", "034218", "041726", "047083", "050392",
    "058124", "063507", "068932", "071245", "075816", "082493",
    "086107", "090654", "093281", "095470", "097613", "099028"
  ],
  expiredCards: ["004892", "025701", "047083", "071245", "093281"],
  // These occasional requests have no catalog entry.
  unknownTitles: ["The Orchard at Midnight", "A Map of Lost Buttons", "The Blue Teapot", "A Summer of Small Things"],
  greetings: [
    "Good afternoon. May I borrow this?",
    "A little reading for the evening, please.",
    "Hello there. I wrote it all down for you.",
    "It's lovely and quiet here today.",
    "No hurry. Take your time, dear."
  ]
};
