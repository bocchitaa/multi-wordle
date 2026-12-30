console.log("ballin'")

import { db } from "./firebase.js";
console.log("Firestore connected:", db);
import { collection, addDoc, getDocs, serverTimestamp, doc, getDoc, setDoc, query, limit } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const WORD_LENGTH=5;
const MAX_GUESSES = 6;
let gameOver = false;

const allTile= document.querySelectorAll(".tile")
const isDailyMode = location.search === "?daily";

// Tournament mode: ?words=5 or ?words=10. Add &seed=123 so friends get the same words.
const urlParams = new URLSearchParams(location.search);
const tournamentSize = Number(urlParams.get("words"));
const isTournamentMode = tournamentSize === 5 || tournamentSize === 10;
const tournamentSeed = Number(urlParams.get("seed")) || Math.floor(Math.random() * 1000000);
 
// One leaderboard per tournament link: same size and same seed = same room
const roomId = tournamentSize + "-" + tournamentSeed;

// Put the seed in the address bar, so copying the link gives friends the same words
if (isTournamentMode && !urlParams.get("seed")) {
  urlParams.set("seed", tournamentSeed);
  history.replaceState(null, "", "?" + urlParams.toString());

  // This is a brand new room, so save it. Join Game only lets you into rooms saved like this.
  setDoc(doc(db, "tournaments", roomId), {
    size: tournamentSize,
    seed: tournamentSeed,
    createdAt: serverTimestamp()
  }).catch(function (error) { console.error("Room save error", error); });
}
let tournamentWords = [];
// Which word we are on (0 is the first one)
let wordNumber = 0;
let solvedCount = 0;
// A word you fail counts as the full 6 guesses
let totalGuesses = 0;
// The clock starts at the first key press
let tournamentStartTime = null;
// True while we wait for Enter to start the next word
let waitingForNext = false;

let answer;
if (isDailyMode) {
  answer = getDailyWord();
} else if (isTournamentMode) {
  tournamentWords = getTournamentWords(tournamentSeed, tournamentSize);
  answer = tournamentWords[0];
  console.log("Tournament seed", tournamentSeed);
} else {
  const randomNumber = Math.floor(Math.random() * ANSWER_WORDS.length);
  answer = ANSWER_WORDS[randomNumber];
}
let currentRow= 0;
let currentColumn=0;
const letters="abcdefghijklmnopqrstuvwxyz";
function addLetter(letter){
if(currentColumn<WORD_LENGTH){
    const tileNumber= currentRow*WORD_LENGTH+currentColumn;

    allTile[tileNumber].textContent=letter;
    currentColumn=currentColumn+1;


}}
function deleteLetter(){
    if(currentColumn>0){
        currentColumn=currentColumn-1;
        const tileNumber= currentRow*WORD_LENGTH+currentColumn;
        allTile[tileNumber].textContent="";
    }
    }
function getCurrentGuess(){
    let guess="";
    for(let column=0;column<WORD_LENGTH;column++){
        const tileNumber=currentRow*WORD_LENGTH+column;
        guess=guess+allTile[tileNumber].textContent;
    }
    return guess;
    }
    // Gives a key its color, but never downgrades it (green beats yellow beats gray)
function colorKey(letter, result) {
  const keyButton = document.querySelector('#keyboard button[data-key="' + letter + '"]');

  // A green key stays green forever
  if (keyButton.classList.contains("correct")) {
    return;
  }

  // A yellow key must not turn gray
  if (keyButton.classList.contains("present") && result === "absent") {
    return;
  }

  // Remove the old color, then add the new one
  keyButton.classList.remove("present", "absent");
  keyButton.classList.add(result);
}
// Colors the current row, making sure each answer letter is used only once
function colorGUESS(guess) {
  // Starts as every letter of the answer. Used letters get crossed out.
  const leftover = answer.split("");
  // Start by assuming every tile is gray
  const results = ["absent", "absent", "absent", "absent", "absent"];

  // Pass 1: find the green tiles first, and cross out their letters
  for (let column = 0; column < WORD_LENGTH; column++) {
    if (guess[column] === answer[column]) {
      results[column] = "correct";
      leftover[column] = "";
    }
  }

  // Pass 2: a gray tile becomes yellow only if its letter is still leftover
  for (let column = 0; column < WORD_LENGTH; column++) {
    const letter = guess[column];
    if (results[column] === "absent" && leftover.includes(letter)) {
      results[column] = "present";
      // Cross out just one copy of this letter
      leftover[leftover.indexOf(letter)] = "";
    }
  }

  // Now paint every tile with its result
  for (let column = 0; column < WORD_LENGTH; column++) {
    const tile = allTile[currentRow * WORD_LENGTH + column];
    tile.classList.add(results[column]);
  }

  // Color the on-screen keys too
  for (let column = 0; column < WORD_LENGTH; column++) {
    colorKey(guess[column], results[column]);
  }
}

// Small message above the board (win, lose, daily, not a real guess).
// It fades away after a few seconds. Pass 0 as seconds to keep it until the next message.
const messageBox = document.getElementById("message");
let messageTimer = null;

function showMessage(text, highlight, seconds) {
  if (seconds === undefined) {
    seconds = 2.5;
  }
  clearTimeout(messageTimer);
  messageBox.textContent = text;
  // Only this part gets the yellow highlighter
  if (highlight) {
    const mark = document.createElement("mark");
    mark.textContent = highlight;
    messageBox.appendChild(mark);
  }
  messageBox.classList.toggle("stay", seconds === 0);
  // Restart the fade animation, in case a message is already showing
  messageBox.style.animation = "none";
  void messageBox.offsetWidth;
  messageBox.style.animation = "";
  messageBox.style.animationDuration = seconds === 0 ? "" : seconds + "s";
  if (seconds > 0 && messageBox.textContent !== "") {
    messageTimer = setTimeout(hideMessage, seconds * 1000);
  }
}

// Makes the message vanish at once
function hideMessage() {
  clearTimeout(messageTimer);
  messageBox.textContent = "";
}
function isValidWord(word) {
  return ANSWER_WORDS.includes(word) || GUESS_WORDS.includes(word);
}
function submitGuess() {
  
  if (currentColumn < WORD_LENGTH) {
    console.log("Not enough letters");
    return;
  }
const guess =getCurrentGuess();
  
  if (!isValidWord(guess)) {
    showMessage("If that's a word, Earth is flat");
    return;
  }

  // The word is real, so clear any old message
  showMessage("");
console.log("your guess is " + guess);
  colorGUESS(guess);
  // Tournaments have no Expand buttons at all
  if (!isTournamentMode) {
    addAnswerItem(guess, currentRow);
  }
    
  if (guess === answer) {
    showMessage("You won!");
    gameOver = true;  
    saveDailyResult(true, currentRow + 1);
    finishWord(true, currentRow + 1);
  }

currentRow = currentRow + 1;
  currentColumn = 0;

  if (currentRow === MAX_GUESSES && !gameOver) {
    showMessage("You lost Mr.Wordoski. The word was " + answer + ".", "", 5);
    gameOver = true;
    saveDailyResult(false, MAX_GUESSES);
    finishWord(false, MAX_GUESSES);
  }  

  // The round is over, so the Expand buttons may show now
  if (gameOver) {
    for (const item of document.querySelectorAll(".answer-item")) {
      item.hidden = false;
    }
  }
}

// Does the real work for one key, whether it came from the keyboard or a click
function processKey(keyName) {
  // A tournament needs a name first, so the game keys wait and the cursor moves to the name field
  if (waitingForName) {
    askForName();
    return;
  }

  // Del makes the message and the tournament choice vanish at once, even when the round is finished
  if (keyName === "Backspace") {
    hideMessage();
    closeTournamentChoice();
  }

  // If the round is finished, ignore every key
  if (gameOver) {
    // In a tournament, Enter starts the next word
    if (waitingForNext && keyName === "Enter") {
      startNextWord();
    }
    return;
  }

  // The tournament clock starts at the first key press
  if (isTournamentMode && tournamentStartTime === null) {
    tournamentStartTime = Date.now();
  }

  const key = keyName.toLowerCase();

  if (keyName === "Enter") {
    submitGuess();
  }

  if (letters.includes(key)) {
    addLetter(key.toUpperCase());
  }

  if (keyName === "Backspace") {
    deleteLetter();
  }
}

// Physical keyboard: pass the name of the pressed key to processKey
function handleKey(event) {
  // A tournament needs a name first, so every key goes into the name field
  if (waitingForName) {
    askForName();
    return;
  }
  processKey(event.key);
}
document.addEventListener("keydown",handleKey);
// On-screen keyboard: one listener for the whole keyboard
const keyboard = document.getElementById("keyboard");

function handleKeyboardClick(event) {
  // event.target is the exact element that was clicked
  const keyName = event.target.dataset.key;

  // Clicks on gaps between buttons have no data-key, so ignore them
  if (keyName) {
    processKey(keyName);
    // Take focus off the button so a physical Enter doesn't "click" it again
    event.target.blur();
  }
}
// Asks the dictionary about a word and prints its first meaning in the Console
async function getMeaning(word) {
  const address = "https://api.dictionaryapi.dev/api/v2/entries/en/" + word.toLowerCase();
  const response = await fetch(address);
  const data = await response.json();

  const partOfSpeech = data[0].meanings[0].partOfSpeech;
  const definition = data[0].meanings[0].definitions[0].definition;
  console.log(partOfSpeech + ": " + definition);
}
keyboard.addEventListener("click", handleKeyboardClick);
// The box that will hold one row per finished word
const allRows = document.querySelectorAll(".row");

// Shows a friendly message and a lookup link when the dictionary has no meaning
function showNotFound(word, panel) {
  panel.textContent = "Meaning not found. ";

  const link = document.createElement("a");
  link.href = "https://www.google.com/search?q=define+" + word.toLowerCase();
  link.target = "_blank";
  link.textContent = "Look it up";
  panel.appendChild(link);
}

// Asks the dictionary for the word and fills the panel with its meanings
async function fillMeaning(word, panel) {
  panel.textContent = "Loading...";
   
  const custom = CUSTOM_MEANINGS[word.toUpperCase()];
  if (custom) {
    panel.textContent = "";
    for (const section of [].concat(custom)) {
      const title = document.createElement("h3");
      title.textContent = section.partOfSpeech;
      panel.appendChild(title);

      const list = document.createElement("ul");
      for (const text of [].concat(section.definition)) {
        const bullet = document.createElement("li");
        bullet.textContent = text;
        list.appendChild(bullet);
      }
      panel.appendChild(list);

      // If this section has an image, show it with its caption underneath
      if (section.image) {
        // <figure> is the HTML box made for "a picture plus its caption"
        const frame = document.createElement("figure");
        frame.className = "meaning-image-frame";

        const picture = document.createElement("img");
        picture.src = section.image;
        picture.alt = word;
        picture.className = "meaning-image";
        frame.appendChild(picture);

        // Only add a caption if this section has one
        if (section.caption) {
          const caption = document.createElement("figcaption");
          caption.className = "meaning-caption";
          caption.textContent = section.caption;
          frame.appendChild(caption);
        }

        panel.appendChild(frame);
      }
    }
    return;
  }

  try {
    const address = "https://api.dictionaryapi.dev/api/v2/entries/en/" + word.toLowerCase();
    const response = await fetch(address);
    const data = await response.json();

    // An unknown word comes back as an object, not a list, so it has no meanings
    if (!response.ok || !Array.isArray(data)) {
      showNotFound(word, panel);
      return;
    }

    panel.textContent = "";

    for (const meaning of data[0].meanings) {
      // A small heading with the part of speech, like "noun"
      const title = document.createElement("h3");
      title.textContent = meaning.partOfSpeech;
      panel.appendChild(title);

      // Only the first 3 definitions, so the panel stays short
      const list = document.createElement("ul");
      for (const item of meaning.definitions.slice(0, 3)) {
        const bullet = document.createElement("li");
        bullet.textContent = item.definition;
        list.appendChild(bullet);
      }
      panel.appendChild(list);
    }
  } catch (error) {
    // No internet, or the service is down: still don't break the game
    showNotFound(word, panel);
  }
}

// Adds one row for a finished word: an Expand button and a hidden panel.
// The meaning loads right away, but the row stays hidden until the round is over
function addAnswerItem(word, rowNumber) {
  const item = document.createElement("div");
  item.className = "answer-item";
  item.hidden = true;

  const button = document.createElement("button");
  button.className = "answer-button";
  button.textContent = "Expand";

  const panel = document.createElement("div");
  panel.className = "meaning";
  panel.hidden = true;

  fillMeaning(word, panel);

  button.addEventListener("click", function () {
    if (panel.hidden) {
      panel.hidden = false;
      button.textContent = "Collapse";
    } else {
      panel.hidden = true;
      button.textContent = "Expand";
    }
    // Stop the button keeping focus, so a later Enter doesn't click it again
    button.blur();
  });

  item.appendChild(button);
  item.appendChild(panel);
  allRows[rowNumber].appendChild(item);
}
function getTodayKey() {
  const today = new Date();
  const year = today.getFullYear();
  // Months start at 0 in JavaScript (January is 0), so we add 1
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// Counts how many days have passed since a fixed start date. 22 Nov 2026 is day 0.
function getDayNumber() {
  const today = new Date();
  const todayStart = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const startDate = Date.UTC(2026, 10, 22);
  return Math.floor((todayStart - startDate) / 86400000);
}

// A "random" number maker that gives the same numbers every time for the same seed
function makeSeededRandom(seed) {
  let state = seed;

  return function () {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Gives today's word. Everyone gets the same word on the same date.
function getDailyWord() {
  // Copy the list, so the real list is not changed
  const shuffled = ANSWER_WORDS.slice();
  // The same fixed seed for everyone, so everyone gets the same shuffled order
  const random = makeSeededRandom(12345);

  // Shuffle: walk from the end of the list to the start, and swap each word
  // with a random word at or before its position
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const temp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = temp;
  }

  // Each day takes the next word. The % wraps around to the start if we run out.
  const dayNumber = getDayNumber();
  const position = ((dayNumber % shuffled.length) + shuffled.length) % shuffled.length;
  return shuffled[position];
}
function saveDailyResult(won, guessCount) {
  // Only Daily mode saves a result
  if (!isDailyMode) {
    return;
  }

  const result = { won: won, guessCount: guessCount, word: answer };
  localStorage.setItem("daily-" + getTodayKey(), JSON.stringify(result));
  showStreak();
}
// When the page opens in Daily mode, check if today's result is already saved
function checkDailyAlreadyPlayed() {
  // Random mode can be played as often as you like
  if (!isDailyMode) {
    return;
  }

  const saved = localStorage.getItem("daily-" + getTodayKey());

  // Nothing saved for today, so the player can play
  if (saved === null) {
    return;
  }

  const result = JSON.parse(saved);
  // Switch the game off, so no key does anything
  gameOver = true;

  if (result.won) {
    showMessage("You already solved today's Daily. ", "You got a wordle in " + result.guessCount + ".", 5);
  } else {
    showMessage("You already played today's Daily. The word was " + result.word + ".", "", 5);
  }
}

// Gives the date text for some days ago: 0 is today, 1 is yesterday, and so on
function getDateKey(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

// Counts how many days in a row the player has won the Daily
function getStreak() {
  let streak = 0;
  let daysAgo = 0;

  // If today's Daily is not played yet, start counting from yesterday
  if (localStorage.getItem("daily-" + getDateKey(0)) === null) {
    daysAgo = 1;
  }

  while (true) {
    const saved = localStorage.getItem("daily-" + getDateKey(daysAgo));

    // A day with no saved result breaks the streak
    if (saved === null) {
      break;
    }
    // A lost day breaks the streak too
    if (!JSON.parse(saved).won) {
      break;
    }

    streak = streak + 1;
    daysAgo = daysAgo + 1;
  }

  return streak;
}

// Shows the streak under the message, in Daily mode only
function showStreak() {
  if (!isDailyMode) {
    return;
  }
  document.getElementById("streak").textContent = "Streak: " + getStreak();
}

// Run the check once, when the page loads
checkDailyAlreadyPlayed();
showStreak();
showProgress();
// Sidebar menu: open, close, and close with the Escape key
const sideMenu = document.getElementById("side-menu");
const menuOverlay = document.getElementById("menu-overlay");

function openMenu() {
  sideMenu.classList.add("open");
  menuOverlay.hidden = false;
}

function closeMenu() {
  sideMenu.classList.remove("open");
  menuOverlay.hidden = true;
}

document.getElementById("menu-open").addEventListener("click", function () {
  openMenu();
  // Take focus off the button so a later Enter doesn't click it again
  this.blur();
});
document.getElementById("menu-close").addEventListener("click", closeMenu);
menuOverlay.addEventListener("click", closeMenu);
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeMenu();
  }
});

// Dark mode toggle: remembers the choice between visits
const themeToggle = document.getElementById("theme-toggle");

if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
}

themeToggle.addEventListener("click", function () {
  document.body.classList.toggle("dark");
  localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
  // Take focus off the button so a later Enter doesn't click it again
  this.blur();
});

// ---------- Tournament mode: 5 or 10 words in a row ----------

// Gives the answer words in a shuffled order that depends only on the seed
function getShuffledAnswers(seed) {
  const shuffled = ANSWER_WORDS.slice();
  const random = makeSeededRandom(seed);

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const temp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = temp;
  }

  return shuffled;
}

// The words for one tournament: the first few words of the shuffled list
function getTournamentWords(seed, count) {
  return getShuffledAnswers(seed).slice(0, count);
}

// Turns seconds into text like "2:05"
function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return minutes + ":" + seconds;
}

// Shows "Word 2 of 5" in the top-right badge, in tournament mode only
function showProgress() {
  if (!isTournamentMode) {
    return;
  }
  document.getElementById("streak").textContent = "Word " + (wordNumber + 1) + " of " + tournamentWords.length;
}

// Called when a word ends, whether it was won or lost
function finishWord(won, guessesUsed) {
  if (!isTournamentMode) {
    return;
  }

  if (won) {
    solvedCount = solvedCount + 1;
  }
  totalGuesses = totalGuesses + guessesUsed;

  const isLastWord = wordNumber === tournamentWords.length - 1;

  if (isLastWord) {
    const seconds = Math.round((Date.now() - tournamentStartTime) / 1000);
    const resultText = won ? "You won! " : "You lost. The word was " + answer + ". ";
    showMessage(
      resultText + "Tournament finished! ",
      solvedCount + " of " + tournamentWords.length + " solved, " + totalGuesses + " guesses, " + formatTime(seconds),
      0
    );
     saveTournamentResult(seconds);
    // The scores are in the menu. Open it once the player has read the result
    setTimeout(openMenu, 3000);
    return;
  }

  // Not the last word: wait for Enter, so the player can see the finished board first
  waitingForNext = true;
  if (won) {
    showMessage("You won! ", "Press Enter for the next word.", 0);
  } else {
    showMessage("Mr.Wordoski. The word was " + answer + ". ", "Press Enter for the next word.", 0);
  }
}

// Clears the board and starts the next word of the tournament
function startNextWord() {
  wordNumber = wordNumber + 1;
  answer = tournamentWords[wordNumber];

  currentRow = 0;
  currentColumn = 0;
  gameOver = false;
  waitingForNext = false;

  // Empty every tile and take its colors away
  for (const tile of allTile) {
    tile.textContent = "";
    tile.classList.remove("correct", "present", "absent");
  }

  // Take the colors off every on-screen key
  for (const key of document.querySelectorAll("#keyboard button")) {
    key.classList.remove("correct", "present", "absent");
  }

  showMessage("");
  showProgress();
}
// Reads the saved name (the name box asks for it once)
function getPlayerName() {
  return localStorage.getItem("playerName") || "Anonymous";
}

// Saves this player's result in Firestore, then shows the leaderboard
async function saveTournamentResult(seconds) {
  try {
    await addDoc(collection(db, "tournaments", roomId, "results"), {
      name: getPlayerName(),
      solved: solvedCount,
      guesses: totalGuesses,
      seconds: seconds,
      createdAt: serverTimestamp()
    });
    await showLeaderboard();
  } catch (error) {
    console.error("Leaderboard error", error);
  }
}

// Reads every result for this room and shows the best 10 in the player list
async function showLeaderboard() {
  const snapshot = await getDocs(collection(db, "tournaments", roomId, "results"));
  const rows = snapshot.docs.map(function (doc) { return doc.data(); });

  // Most solved first, then fewest guesses, then fastest
  rows.sort(function (a, b) {
    return b.solved - a.solved || a.guesses - b.guesses || a.seconds - b.seconds;
  });

  const list = document.getElementById("player-list");
  list.textContent = "";

  if (rows.length === 0) {
    const empty = document.createElement("div");
    empty.className = "leaderboard__empty";
    empty.textContent = "No results yet";
    list.appendChild(empty);
    return;
  }

  // Your own rows light up
  const myName = localStorage.getItem("playerName");
  rows.slice(0, 10).forEach(function (row, index) {
    list.appendChild(makePlayerRow(index + 1, row, row.name === myName));
  });
}

// Builds one row of the player list. The name uses textContent,
// so a player can't sneak code in through their name
function makePlayerRow(rank, row, isMe) {
  const item = document.createElement("div");
  item.className = isMe ? "leaderboard__row leaderboard__row--me" : "leaderboard__row";

  const rankText = document.createElement("span");
  rankText.className = "leaderboard__rank";
  rankText.textContent = rank;

  const nameText = document.createElement("span");
  nameText.className = "leaderboard__name";
  nameText.textContent = row.name;

  const solvedText = document.createElement("span");
  solvedText.className = "leaderboard__stat";
  solvedText.textContent = row.solved + "/" + tournamentSize;

  const guessesText = document.createElement("span");
  guessesText.className = "leaderboard__stat";
  guessesText.textContent = row.guesses;

  const timeText = document.createElement("span");
  timeText.className = "leaderboard__stat";
  timeText.textContent = formatTime(row.seconds);

  item.appendChild(rankText);
  item.appendChild(nameText);
  item.appendChild(solvedText);
  item.appendChild(guessesText);
  item.appendChild(timeText);
  return item;
}
// ---------- "Tournament" button: opens the doodle box to choose 5 or 10 words ----------

const tournamentChoice = document.getElementById("tournament-choice");
const choiceOverlay = document.getElementById("choice-overlay");

// Like the message above the board, the choice goes away by itself after a few seconds
let choiceTimer = null;

function openTournamentChoice() {
  joinBox.hidden = true;
  tournamentChoice.hidden = false;
  choiceOverlay.hidden = false;
  clearTimeout(choiceTimer);
  choiceTimer = setTimeout(closeTournamentChoice, 6000);
}

function closeTournamentChoice() {
  clearTimeout(choiceTimer);
  tournamentChoice.hidden = true;
  choiceOverlay.hidden = true;
  joinBox.hidden = true;
}

document.getElementById("play-tournament").addEventListener("click", function (event) {
  // The button is a link to "#", so stop the page from jumping
  event.preventDefault();
  // This button is inside the menu, so close it to show the choice
  closeMenu();
  openTournamentChoice();
  // Take focus off the button so a later Enter doesn't click it again
  this.blur();
});

// Click the dark area, or press Escape, to close the box
choiceOverlay.addEventListener("click", closeTournamentChoice);
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeTournamentChoice();
  }
});

// ---------- Menu in tournament mode: room code, name box and scores ----------

const rightPanel = document.getElementById("right-panel");
const nameInput = document.getElementById("name-input");

// True until a tournament player has given a name
let waitingForName = isTournamentMode && !localStorage.getItem("playerName");
nameInput.value = localStorage.getItem("playerName") || "";

// Opens the menu with the cursor in the name field
function askForName() {
  openMenu();
  nameInput.focus();
}

// Enter saves the name and closes the menu. The name can be changed here at any time.
// The keys stop here, so the game does not see them.
nameInput.addEventListener("keydown", function (event) {
  event.stopPropagation();
  if (event.key === "Enter") {
    const name = nameInput.value.trim().slice(0, 12) || "Anonymous";
    localStorage.setItem("playerName", name);
    nameInput.value = name;
    waitingForName = false;
    nameInput.blur();
    closeMenu();
    showLeaderboard();
  }
});

document.getElementById("refresh-board").addEventListener("click", function () {
  showLeaderboard().catch(function (error) { console.error("Leaderboard error", error); });
  // Take focus off the button so a later Enter doesn't click it again
  this.blur();
});

if (isTournamentMode) {
  rightPanel.hidden = false;
  // No saved name yet: show the name box right away
  if (waitingForName) {
    openMenu();
  }
  showLeaderboard().catch(function (error) { console.error("Leaderboard error", error); });
}

// ---------- Room code: a short code instead of copying the address ----------

const joinBox = document.getElementById("join-box");
const joinInput = document.getElementById("join-input");

// Turns size + seed into a code. A = 5 words, B = 10 words.
function makeRoomCode(size, seed) {
  return (size === 5 ? "A" : "B") + seed.toString(36).toUpperCase();
}

// Turns a code back into size + seed. Gives null if the code is wrong.
function readRoomCode(text) {
  // Drop spaces, quotes and dots that sneak in when a code is copied from a chat
  const code = text.toUpperCase().replace(/[\s"'.]/g, "");
  if (!/^[AB][0-9A-Z]{1,8}$/.test(code)) {
    return null;
  }
  const size = code[0] === "A" ? 5 : 10;
  const seed = parseInt(code.slice(1), 36);
  if (!seed) {
    return null;
  }
  return { size: size, seed: seed };
}

function openJoinBox() {
  closeTournamentChoice();
  joinBox.hidden = false;
  choiceOverlay.hidden = false;
  joinInput.value = "";
  joinInput.placeholder = "Code";
  joinInput.focus();
}

// Asks Firestore if a room really exists
async function roomExists(id) {
  const roomDoc = await getDoc(doc(db, "tournaments", id));
  if (roomDoc.exists()) {
    return true;
  }
  // Older rooms, made before rooms were saved, only have results. One result is enough.
  const results = await getDocs(query(collection(db, "tournaments", id, "results"), limit(1)));
  return !results.empty;
}

async function joinGame() {
  // Nothing typed yet, so there is nothing to call wrong
  if (joinInput.value.trim() === "") {
    joinInput.focus();
    return;
  }

  const typedCode = joinInput.value;
  const room = readRoomCode(joinInput.value);
  if (room === null) {
    joinInput.value = "";
    joinInput.placeholder = "Wrong code";
    return;
  }

  joinInput.value = "";
  joinInput.placeholder = "Checking...";

  try {
    // A code that looks right but was never made by anyone is still wrong
    if (!(await roomExists(room.size + "-" + room.seed))) {
      joinInput.placeholder = "No such room";
      return;
    }
  } catch (error) {
    console.error("Join error", error);
    // The database rules may not let us look rooms up. The code itself holds the size and
    // the seed, so the game still works: let the player in. Any other error is a bad connection.
    if (error.code !== "permission-denied") {
      joinInput.value = typedCode;
      joinInput.placeholder = "Try again";
      return;
    }
  }

  location.href = "index.html?words=" + room.size + "&seed=" + room.seed;
}

document.getElementById("join-game").addEventListener("click", function (event) {
  event.preventDefault();
  openJoinBox();
  this.blur();
});

document.getElementById("join-go").addEventListener("click", function (event) {
  event.preventDefault();
  joinGame();
});

// The keys stop here, so the game does not see them (same trick as the name box)
joinInput.addEventListener("keydown", function (event) {
  event.stopPropagation();
  if (event.key === "Enter") {
    joinGame();
  }
  if (event.key === "Escape") {
    closeTournamentChoice();
  }
});

// Show the code in the right panel and let the player copy it
const roomCodeInput = document.getElementById("room-code");
roomCodeInput.addEventListener("keydown", function (event) {
  event.stopPropagation();
});

if (isTournamentMode) {
  roomCodeInput.value = makeRoomCode(tournamentSize, tournamentSeed);
}

document.getElementById("copy-code").addEventListener("click", function () {
  navigator.clipboard.writeText(roomCodeInput.value);
  this.textContent = "Copied!";
  setTimeout(() => { this.textContent = "Copy code"; }, 1500);
  // Take focus off the button so a later Enter doesn't click it again
  this.blur();
});