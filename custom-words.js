// Your own words and meanings. Everybody on the website can see them.
const CUSTOM_MEANINGS = {};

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