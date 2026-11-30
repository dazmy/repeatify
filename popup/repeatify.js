import { exec, sfw, err } from "../modules/shared.js";

const button = document.getElementById("play");
const recentSong = document.querySelector("input#recentSong");
const loopSong = document.querySelector("input#loop");
const buttonSave = document.querySelector("button#saveRepeat");
const leftRepeat = document.querySelector("span#leftRepeat");
const everySong = document.querySelector("input#every");
const sfwSong = document.querySelector("input#sfw");
const buttonStart = document.querySelector("input#startTime");
const textStartTime = document.querySelector("span#startTimeValue");
const buttonEnd = document.querySelector("input#endTime");
const textEndTime = document.querySelector("span#endTimeValue");
const buttonPlayRepeatTime = document.querySelector("button#playRepeatTime");
const buttonResetRepeatTime = document.querySelector("button#resetRepeatTime");
const themeToggle = document.querySelector("button#themeToggle");

function applyTheme(theme) {
  const isLight = theme === "light";
  document.documentElement.dataset.theme = isLight ? "light" : "dark";
  themeToggle.textContent = isLight ? "☾" : "☀";
  themeToggle.setAttribute(
    "aria-label",
    isLight ? "Switch to dark mode" : "Switch to light mode"
  );
}

function checkLoop(isLoop) {
  if (isLoop) {
    recentSong.disabled = true;
    buttonSave.disabled = true;
    leftRepeat.textContent = "∞";
    everySong.disabled = true;
  } else {
    recentSong.disabled = false;
    buttonSave.disabled = false;
    browser.storage.local.get(["leftRepeat"], (data) => {
      leftRepeat.textContent = data.leftRepeat || 0;
    });
    everySong.disabled = !parseInt(recentSong.value);
  }
}

function repeatRecent(tabs, repeat) {
  browser.tabs.sendMessage(tabs[0].id, {
    action: "repeat-recent",
    value: repeat,
  });
  browser.storage.local.set({ repeatRecent: repeat, leftRepeat: repeat });
  recentSong.value = repeat;
  leftRepeat.textContent = repeat;
}

function loop(tabs, isLoop) {
  checkLoop(isLoop);
  browser.tabs.sendMessage(tabs[0].id, {
    action: "loop",
    value: isLoop,
  });
  browser.storage.local.set({ loop: isLoop });
}

function every(tabs, isEvery) {
  browser.tabs.sendMessage(tabs[0].id, {
    action: "every",
    value: isEvery,
  });
  browser.storage.local.set({ every: isEvery });
}

function setTime(tabs, timeType) {
  if (timeType === "start") {
    browser.tabs.sendMessage(tabs[0].id, {
      action: "start-time",
      value: timeType,
    });
  } else if (timeType === "end") {
    browser.tabs.sendMessage(tabs[0].id, {
      action: "end-time",
      value: timeType,
    });
  }
}

function playRepeatTime(tabs) {
  browser.tabs.sendMessage(tabs[0].id, {
    action: "play-repeat-time",
  });
}

function resetRepeatTime(tabs) {
  browser.tabs.sendMessage(tabs[0].id, {
    action: "reset-repeat-time",
  });
}

/**
 * set value input
 */
browser.storage.local.get(["repeatRecent", "loop", "every", "sfw", "startTime", "endTime", "theme"], (data) => {
  recentSong.value = data.repeatRecent || 0;
  loopSong.checked = data.loop || false;
  everySong.checked = data.every || false;
  sfwSong.checked = data.sfw || false;
  textStartTime.textContent = data.startTime || "";
  textEndTime.textContent = data.endTime || "";
  applyTheme(data.theme || "light");

  checkLoop(loopSong.checked);
});

browser.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") return;

  if (changes.startTime) textStartTime.textContent = changes.startTime.newValue || "";
  if (changes.endTime)   textEndTime.textContent   = changes.endTime.newValue   || "";
  if (changes.theme) applyTheme(changes.theme.newValue || "light");
});

/**
 * event listener
 */
themeToggle.addEventListener("click", () => {
  const nextTheme =
    document.documentElement.dataset.theme === "light" ? "dark" : "light";
  applyTheme(nextTheme);
  browser.storage.local.set({ theme: nextTheme });
});

button.addEventListener("click", () => {
  browser.tabs
    .query({ url: "*://music.youtube.com/*" })
    .then((tabs) => exec(tabs, browser))
    .catch(err);
});

recentSong.addEventListener("input", () => {
  everySong.disabled = !parseInt(recentSong.value);
});

buttonSave.addEventListener("click", () => {
  browser.tabs
    .query({ url: "*://music.youtube.com/*" })
    .then((tabs) => repeatRecent(tabs, recentSong.value))
    .catch(err);
});

loopSong.addEventListener("change", (e) => {
  browser.tabs
    .query({ url: "*://music.youtube.com/*" })
    .then((tabs) => loop(tabs, e.target.checked))
    .catch(err);
});

everySong.addEventListener("change", (e) => {
  browser.tabs
    .query({ url: "*://music.youtube.com/*" })
    .then((tabs) => every(tabs, e.target.checked))
    .catch(err);
});

sfwSong.addEventListener("change", (e) => {
  browser.tabs
    .query({ url: "*://music.youtube.com/*" })
    .then((tabs) => sfw(tabs, e.target.checked))
    .catch(err);
});

buttonStart.addEventListener("click", () => {
  browser.tabs
    .query({ url: "*://music.youtube.com/*" })
    .then((tabs) => setTime(tabs, "start"))
    .catch(err);
});

buttonEnd.addEventListener("click", () => {
  browser.tabs
    .query({ url: "*://music.youtube.com/*" })
    .then((tabs) => setTime(tabs, "end"))
    .catch(err);
});

buttonPlayRepeatTime.addEventListener("click", () => {
  browser.tabs
    .query({ url: "*://music.youtube.com/*" })
    .then((tabs) => playRepeatTime(tabs))
    .catch(err);
});

buttonResetRepeatTime.addEventListener("click", () => {
  browser.tabs
    .query({ url: "*://music.youtube.com/*" })
    .then((tabs) => resetRepeatTime(tabs))
    .catch(err);
});