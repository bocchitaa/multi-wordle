const CUSTOM_MEANINGS = {
  RSHAD: [
    { partOfSpeech: "The love of my life", definition: "Wuthering Waves dalal." },
    { partOfSpeech: "To do", definition: "Be loving, but don't let him catch you playing Genshin Impact." }
  ],
  AJRAF: [
    { partOfSpeech: "Asshole", definition: "Worst ML player you'll encounter." }
  ],
  RABBI: [
    { partOfSpeech: "Will you marry me?", definition: "Please please please", image: "rabbi.jpg", caption: "you and me"}
  ]
};

// Make sure every custom word is also in the word lists
for (const customWord of Object.keys(CUSTOM_MEANINGS)) {
  if (!ANSWER_WORDS.includes(customWord)) {
    ANSWER_WORDS.push(customWord);
  }
  if (!GUESS_WORDS.includes(customWord)) {
    GUESS_WORDS.push(customWord);
  }
}
// Make sure every custom word is also in the word lists
for (const customWord of Object.keys(CUSTOM_MEANINGS)) {
  if (!ANSWER_WORDS.includes(customWord)) {
    ANSWER_WORDS.push(customWord);
  }
  if (!GUESS_WORDS.includes(customWord)) {
    GUESS_WORDS.push(customWord);
  }
}