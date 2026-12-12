"use strict";
/* Short read-aloud stories with a question or two. Bank "a" is for Year 0 to 1 (picture answers),
   bank "b" for Years 2 to 4. Each question: [question, right answer, wrong answers...];
   in bank "a" an answer is [emoji, word]. Data only: could move to content/stories.json later. */
window.PT_STORIES = {
  a: [
    { id: "kiwi-night", title: "Kiwi at Night", pic: "🥝🌙🐛",
      text: ["Kiri the kiwi wakes up when the sun goes down.", "She pokes her long beak in the soft ground.", "Sniff, sniff! She finds a fat worm.", "Yum! Kiri is happy."],
      qs: [["When does Kiri wake up?", ["🌙", "at night"], ["☀️", "in the morning"], ["🍽️", "at lunch"]],
        ["What does Kiri find?", ["🐛", "a worm"], ["🍎", "an apple"], ["🐟", "a fish"]]] },
    { id: "beach-day", title: "Beach Day", pic: "🏖️🪣🦀",
      text: ["Tama goes to the beach with Nana.", "He digs a big hole with his red bucket.", "A little crab runs past his feet!", "Tama laughs and waves goodbye to the crab."],
      qs: [["Who goes to the beach with Tama?", ["👵", "Nana"], ["👮", "a police officer"], ["🐶", "a dog"]],
        ["What runs past his feet?", ["🦀", "a crab"], ["🐈", "a cat"], ["🐸", "a frog"]]] },
    { id: "lost-jandal", title: "The Lost Jandal", pic: "🩴❓🐕",
      text: ["Mia has one blue jandal.", "Where is the other one?", "She looks under the bed. No jandal.", "Then she sees Rex the dog with it in his mouth!"],
      qs: [["What colour is the jandal?", ["🔵", "blue"], ["🔴", "red"], ["🟢", "green"]],
        ["Who has the jandal?", ["🐕", "Rex the dog"], ["🐦", "a bird"], ["👶", "the baby"]]] },
    { id: "pohutukawa", title: "The Red Tree", pic: "🌳🔴🎄",
      text: ["In summer the big tree by the sea turns red.", "It is a pōhutukawa tree.", "People call it the New Zealand Christmas tree.", "The tūī come to drink from the red flowers."],
      qs: [["What colour does the tree turn?", ["🔴", "red"], ["🟣", "purple"], ["⚪", "white"]],
        ["Which bird drinks from the flowers?", ["🐦", "the tūī"], ["🦆", "a duck"], ["🐧", "a penguin"]]] }
  ],
  b: [
    { id: "glowworm-cave", title: "The Glowworm Cave", pic: "🛶✨🕳️",
      text: ["Jackson's class went on a trip to the Waitomo caves.", "They climbed into a little boat and the guide turned off her torch.",
        "At first it was completely dark. Then, one by one, tiny blue lights appeared on the roof of the cave.",
        "\"Those are glowworms,\" the guide whispered. \"They glow to catch insects for dinner.\"",
        "Nobody said a word. It looked like the whole night sky was hiding underground."],
      qs: [["Why do glowworms glow?", "to catch insects to eat", "to scare away bats", "because they are hot"],
        ["What did the cave roof look like?", "a night sky full of stars", "a rainbow", "a big ocean"]] },
    { id: "hangi-day", title: "Hāngī Day", pic: "🔥🪨🍠",
      text: ["Early on Saturday, Uncle Rawiri lit a big fire to heat the stones.", "When the stones were glowing hot, everyone helped put them in a deep pit.",
        "Baskets of meat, kūmara and pumpkin went on top, covered with wet cloths and earth.",
        "Then they waited. Ari played touch rugby with his cousins for hours.",
        "When the food came out it was soft, smoky and delicious. Ari had two plates."],
      qs: [["What was used to cook the food?", "hot stones in a pit", "a microwave", "the sun"],
        ["What did Ari do while they waited?", "played touch rugby", "went to sleep", "read a book"]] },
    { id: "weta-visitor", title: "The Wētā Visitor", pic: "🦗🏠😱",
      text: ["Lily heard a scratching noise inside her gumboot.", "She tipped it upside down and out climbed a giant wētā, as big as her hand!",
        "Lily jumped back, but her dad said, \"Don't worry, wētā are gentle. They have lived in Aotearoa since the time of the dinosaurs.\"",
        "Together they carried the boot outside and let the wētā walk into the garden.",
        "Lily decided to check her gumboots every morning from now on."],
      qs: [["Where was the wētā hiding?", "in a gumboot", "under the bed", "in the fridge"],
        ["What will Lily do every morning now?", "check her gumboots", "feed the wētā", "go to the zoo"]] },
    { id: "kite-day", title: "The Windy Kite", pic: "🪁💨⛰️",
      text: ["It was the windiest day of the year in Wellington.", "Sam and his sister Ana carried their new kite up the hill.",
        "The first time Sam let go, the kite crashed straight into the grass.",
        "\"Run into the wind,\" Ana said. Sam tried again, and this time the kite shot up high above the harbour.",
        "They took turns holding the string until their arms were tired."],
      qs: [["Why did the kite fly the second time?", "Sam ran into the wind", "the wind stopped", "Ana threw it"],
        ["Which city is the story in?", "Wellington", "Auckland", "Christchurch"]] }
  ]
};
